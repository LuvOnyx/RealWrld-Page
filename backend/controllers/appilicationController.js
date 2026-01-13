const Application = require('../models/Application')
const Notification = require('../models/Notification')

exports.getAllApplications = async (req, res) => {
  try {
    const applications = await Application.find()
      .populate('applicant', 'username email')
      .populate('reviewedBy', 'username')
      .sort({ createdAt: -1 })
    
    res.json(applications)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.getApplication = async (req, res) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('applicant', 'username email')
      .populate('reviewedBy', 'username')
    
    if (!application) return res.status(404).json({ message: 'Application not found' })
    res.json(application)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.submitApplication = async (req, res) => {
  try {
    const { username, age, experience, motivation } = req.body

    const application = new Application({
      applicant: req.user.id,
      username,
      age,
      experience,
      motivation
    })

    await application.save()
    await application.populate('applicant', 'username email')
    res.status(201).json(application)
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}

exports.reviewApplication = async (req, res) => {
  try {
    const { status, reviewNotes } = req.body

    const application = await Application.findByIdAndUpdate(
      req.params.id,
      {
        status,
        reviewNotes,
        reviewedBy: req.user.id,
        reviewedAt: Date.now()
      },
      { new: true }
    ).populate('applicant', 'username email').populate('reviewedBy', 'username')

    if (!application) return res.status(404).json({ message: 'Application not found' })

    // Send notification to applicant
    const message = status === 'approved' 
      ? 'Congratulations! Your application has been approved!' 
      : 'Unfortunately, your application was not approved. Please try again later.'

    const notification = new Notification({
      recipient: application.applicant._id,
      type: 'moderation',
      message,
      relatedUser: req.user.id
    })
    await notification.save()

    res.json(application)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}
