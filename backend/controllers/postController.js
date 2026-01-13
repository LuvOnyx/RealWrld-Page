const ForumPost = require('../models/Post')
const Notification = require('../models/Notification')

exports.getAllPosts = async (req, res) => {
  try {
    const posts = await ForumPost.find()
      .populate('author', 'username avatar role')
      .populate('likes', 'username')
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(100)
    
    res.json(posts)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.getPostById = async (req, res) => {
  try {
    const post = await ForumPost.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    )
      .populate('author', 'username avatar role')
      .populate('likes', 'username')

    if (!post) return res.status(404).json({ message: 'Post not found' })
    res.json(post)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.createPost = async (req, res) => {
  try {
    const { title, content, category, image } = req.body

    const post = new ForumPost({
      title,
      content,
      category,
      image,
      author: req.user.id
    })

    await post.save()
    await post.populate('author', 'username avatar role')
    res.status(201).json(post)
  } catch (err) {
    res.status(400).json({ message: err.message })
  }
}

exports.likePost = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id)
    if (!post) return res.status(404).json({ message: 'Post not found' })

    if (!post.likes.includes(req.user.id)) {
      post.likes.push(req.user.id)
      
      // Create notification
      const notification = new Notification({
        recipient: post.author,
        type: 'post_like',
        message: `Someone liked your post: "${post.title}"`,
        relatedPost: post._id,
        relatedUser: req.user.id
      })
      await notification.save()
    } else {
      post.likes = post.likes.filter(id => id.toString() !== req.user.id)
    }

    await post.save()
    res.json(post)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.deletePost = async (req, res) => {
  try {
    const post = await ForumPost.findById(req.params.id)
    if (!post) return res.status(404).json({ message: 'Post not found' })

    if (post.author.toString() !== req.user.id) {
      return res.status(403).json({ message: 'Not authorized' })
    }

    await ForumPost.findByIdAndRemove(req.params.id)
    res.json({ message: 'Post deleted' })
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.pinPost = async (req, res) => {
  try {
    const post = await ForumPost.findByIdAndUpdate(
      req.params.id,
      { isPinned: true },
      { new: true }
    )
    res.json(post)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}

exports.lockPost = async (req, res) => {
  try {
    const post = await ForumPost.findByIdAndUpdate(
      req.params.id,
      { isLocked: true },
      { new: true }
    )
    res.json(post)
  } catch (err) {
    res.status(500).json({ message: err.message })
  }
}
