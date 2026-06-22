const API_BASE_URL = 'http://localhost:5000/api';
const TARGET_PROFILE_ID = 1;

// Store the page elements that the app updates.
const elements = {
    feed: document.getElementById('feed-posts'),
    postForm: document.getElementById('post-form'),
    postInput: document.getElementById('post-input'),
    followBtn: document.getElementById('follow-btn'),
    followerCount: document.getElementById('follower-count'),
    profileName: document.getElementById('profile-name'),
    profileBio: document.getElementById('profile-bio'),
};

// Send a request and stop if the API returns an error.
async function requestJson(url, options = {}) {
    const response = await fetch(url, options);

    if (!response.ok) {
        throw new Error(`Request failed: ${response.status}`);
    }

    return response.json();
}

// Escape user content before putting it into HTML.
function escapeHTML(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}

// Use the local profile image for the main user.
function getAvatarSrc(post) {
    return post.author === 'Abbas Ali' ? '1760442337121.jpg' : post.avatar;
}

// Build the HTML for all comments on a post.
function renderComments(comments) {
    return comments.map((comment) => `
        <div class="comment-item">
            <strong>${escapeHTML(comment.user)}:</strong> ${escapeHTML(comment.text)}
        </div>
    `).join('');
}

// Build one post card for the activity feed.
function renderPost(post) {
    const likeIcon = post.isLiked ? '&hearts;' : '&#9825;';

    return `
        <article class="post">
            <div class="post-header">
                <img src="${escapeHTML(getAvatarSrc(post))}" alt="Avatar" class="avatar-sm">
                <div class="post-user-details">
                    <h4>${escapeHTML(post.author)}</h4>
                    <span class="post-time">${escapeHTML(post.time)}</span>
                </div>
            </div>

            <div class="post-content">
                <p>${escapeHTML(post.content)}</p>
            </div>

            <div class="post-actions">
                <button class="action-btn like-btn ${post.isLiked ? 'liked' : ''}" onclick="toggleLike(${post.id})">
                    ${likeIcon} <span class="like-count">${post.likes}</span> Likes
                </button>
            </div>

            <div class="comments-section">
                <div class="comments-list">${renderComments(post.comments)}</div>
                <form class="comment-form" onsubmit="handleCommentSubmit(event, ${post.id})">
                    <input type="text" placeholder="Write a comment..." required>
                    <button type="submit" class="btn-sm">Reply</button>
                </form>
            </div>
        </article>
    `;
}

// Load profile data from the backend and update the profile card.
async function fetchUserProfile() {
    try {
        const user = await requestJson(`${API_BASE_URL}/user/${TARGET_PROFILE_ID}`);

        elements.profileName.textContent = user.name;
        elements.profileBio.textContent = user.bio;
        elements.followerCount.innerHTML = `<strong>${user.followerCount.toLocaleString()}</strong> Followers`;
        elements.followBtn.textContent = user.isFollowing ? 'Following' : 'Follow';
        elements.followBtn.className = user.isFollowing
            ? 'btn btn-primary btn-following'
            : 'btn btn-primary';
    } catch (error) {
        console.error('Could not load user profile:', error);
    }
}

// Load all posts from the backend and render the feed.
async function fetchAndRenderFeed() {
    try {
        const posts = await requestJson(`${API_BASE_URL}/posts`);
        elements.feed.innerHTML = posts.map(renderPost).join('');
    } catch (error) {
        console.error('Could not load feed:', error);
    }
}

// Create a new post when the post form is submitted.
elements.postForm.addEventListener('submit', async (event) => {
    event.preventDefault();

    const content = elements.postInput.value.trim();
    if (!content) return;

    try {
        await requestJson(`${API_BASE_URL}/posts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content }),
        });

        elements.postInput.value = '';
        await fetchAndRenderFeed();
    } catch (error) {
        console.error('Could not create post:', error);
    }
});

// Toggle follow status when the follow button is clicked.
elements.followBtn.addEventListener('click', async () => {
    try {
        await requestJson(`${API_BASE_URL}/user/${TARGET_PROFILE_ID}/follow`, {
            method: 'POST',
        });
        await fetchUserProfile();
    } catch (error) {
        console.error('Could not update follow status:', error);
    }
});

// Toggle a post like and refresh the feed.
window.toggleLike = async (postId) => {
    try {
        await requestJson(`${API_BASE_URL}/posts/${postId}/like`, {
            method: 'POST',
        });
        await fetchAndRenderFeed();
    } catch (error) {
        console.error('Could not update like:', error);
    }
};

// Add a comment to a post and refresh the feed.
window.handleCommentSubmit = async (event, postId) => {
    event.preventDefault();

    const form = event.target;
    const input = form.querySelector('input');
    const text = input.value.trim();

    if (!text) return;

    try {
        await requestJson(`${API_BASE_URL}/posts/${postId}/comments`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ text }),
        });

        input.value = '';
        await fetchAndRenderFeed();
    } catch (error) {
        console.error('Could not add comment:', error);
    }
};

// Start the app by loading the profile and feed.
fetchUserProfile();
fetchAndRenderFeed();
