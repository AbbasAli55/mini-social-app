const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
const PORT = process.env.PORT || 5000;

// Create a reusable MySQL connection pool for all routes.
const db = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'mini_social_app',
  waitForConnections: true,
  connectionLimit: 10,
});

app.use(cors());
app.use(express.json());

// Convert a database timestamp into a simple relative time label.
function formatTime(dateValue) {
  const created = new Date(dateValue);
  const seconds = Math.floor((Date.now() - created.getTime()) / 1000);

  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? '' : 's'} ago`;
}

// Check that the API and database connection are working.
app.get('/api/health', async (req, res) => {
  await db.query('SELECT 1');
  res.json({ ok: true });
});

// Return one user profile for the frontend profile card.
app.get('/api/user/:id', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      `SELECT id, name, bio, avatar, follower_count AS followerCount, is_following AS isFollowing
       FROM users
       WHERE id = ?`,
      [req.params.id],
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'User not found' });
    }

    res.json({
      ...rows[0],
      isFollowing: Boolean(rows[0].isFollowing),
    });
  } catch (error) {
    next(error);
  }
});

// Toggle the follow state and update the follower count.
app.post('/api/user/:id/follow', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      'SELECT is_following FROM users WHERE id = ?',
      [req.params.id],
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'User not found' });
    }

    const nextFollowState = rows[0].is_following ? 0 : 1;
    const followerDelta = nextFollowState ? 1 : -1;

    await db.query(
      `UPDATE users
       SET is_following = ?, follower_count = GREATEST(follower_count + ?, 0)
       WHERE id = ?`,
      [nextFollowState, followerDelta, req.params.id],
    );

    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// Return all posts with their author details and comments.
app.get('/api/posts', async (req, res, next) => {
  try {
    const [posts] = await db.query(
      `SELECT posts.id, posts.content, posts.likes, posts.is_liked AS isLiked,
              posts.created_at AS createdAt, users.name AS author, users.avatar
       FROM posts
       JOIN users ON users.id = posts.user_id
       ORDER BY posts.created_at DESC`,
    );

    const postIds = posts.map((post) => post.id);
    let commentsByPost = {};

    if (postIds.length) {
      const [comments] = await db.query(
        `SELECT comments.post_id AS postId, comments.text, users.name AS user
         FROM comments
         JOIN users ON users.id = comments.user_id
         WHERE comments.post_id IN (?)
         ORDER BY comments.created_at ASC`,
        [postIds],
      );

      commentsByPost = comments.reduce((grouped, comment) => {
        grouped[comment.postId] = grouped[comment.postId] || [];
        grouped[comment.postId].push({
          user: comment.user,
          text: comment.text,
        });
        return grouped;
      }, {});
    }

    res.json(posts.map((post) => ({
      id: post.id,
      author: post.author,
      avatar: post.avatar,
      content: post.content,
      likes: post.likes,
      isLiked: Boolean(post.isLiked),
      time: formatTime(post.createdAt),
      comments: commentsByPost[post.id] || [],
    })));
  } catch (error) {
    next(error);
  }
});

// Create a new post for the main user.
app.post('/api/posts', async (req, res, next) => {
  try {
    const content = String(req.body.content || '').trim();

    if (!content) {
      return res.status(400).json({ message: 'Post content is required' });
    }

    const [result] = await db.query(
      'INSERT INTO posts (user_id, content) VALUES (?, ?)',
      [1, content],
    );

    res.status(201).json({ id: result.insertId, content });
  } catch (error) {
    next(error);
  }
});

// Toggle like state for a post and update its like count.
app.post('/api/posts/:id/like', async (req, res, next) => {
  try {
    const [rows] = await db.query(
      'SELECT is_liked FROM posts WHERE id = ?',
      [req.params.id],
    );

    if (!rows.length) {
      return res.status(404).json({ message: 'Post not found' });
    }

    const nextLikeState = rows[0].is_liked ? 0 : 1;
    const likeDelta = nextLikeState ? 1 : -1;

    await db.query(
      `UPDATE posts
       SET is_liked = ?, likes = GREATEST(likes + ?, 0)
       WHERE id = ?`,
      [nextLikeState, likeDelta, req.params.id],
    );

    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// Add a new comment to a post.
app.post('/api/posts/:id/comments', async (req, res, next) => {
  try {
    const text = String(req.body.text || '').trim();

    if (!text) {
      return res.status(400).json({ message: 'Comment text is required' });
    }

    await db.query(
      'INSERT INTO comments (post_id, user_id, text) VALUES (?, ?, ?)',
      [req.params.id, 1, text],
    );

    res.status(201).json({ ok: true });
  } catch (error) {
    next(error);
  }
});

// Send a generic JSON error response for unhandled route errors.
app.use((error, req, res, next) => {
  console.error(error);
  res.status(500).json({ message: 'Server error' });
});

// Start the API server.
app.listen(PORT, () => {
  console.log(`API server running at http://localhost:${PORT}`);
});
