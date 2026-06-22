-- Create the application database if it does not already exist.
CREATE DATABASE IF NOT EXISTS mini_social_app
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Select the app database before creating tables.
USE mini_social_app;

-- Store profile information for users.
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  bio VARCHAR(255) NOT NULL,
  avatar VARCHAR(255) NOT NULL,
  follower_count INT NOT NULL DEFAULT 0,
  is_following TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Store posts created by users.
CREATE TABLE IF NOT EXISTS posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  content TEXT NOT NULL,
  likes INT NOT NULL DEFAULT 0,
  is_liked TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT posts_user_id_fk
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
);

-- Store comments connected to posts and users.
CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  text TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT comments_post_id_fk
    FOREIGN KEY (post_id) REFERENCES posts(id)
    ON DELETE CASCADE,
  CONSTRAINT comments_user_id_fk
    FOREIGN KEY (user_id) REFERENCES users(id)
    ON DELETE CASCADE
);

-- Add the default profile used by the frontend.
INSERT INTO users (id, name, bio, avatar, follower_count, is_following)
VALUES
  (1, 'Abbas Ali', 'Digital Content Creator & Developer | Building clean web apps', '1760442337121.jpg', 1240, 0)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  bio = VALUES(bio),
  avatar = VALUES(avatar);

-- Add the first feed post shown when the app starts.
INSERT INTO posts (id, user_id, content, likes, is_liked, created_at)
VALUES
  (1, 1, 'Welcome to my mini social media network!', 0, 0, NOW())
ON DUPLICATE KEY UPDATE
  content = VALUES(content);
