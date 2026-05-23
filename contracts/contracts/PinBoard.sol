// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title PinBoard — Community bulletin board with expiring posts
contract PinBoard {
    struct Post {
        uint256 id;
        address author;
        string title;
        string content;
        string category; // "Announce", "Event", "Offer", "Other"
        uint256 expiresAt;
        uint256 createdAt;
    }

    Post[] public posts;
    uint256 public totalPosts;

    uint256 public constant MAX_DURATION = 7 days;
    uint256 public constant MIN_DURATION = 1 hours;

    event PostCreated(uint256 indexed id, address indexed author, string title, uint256 expiresAt);

    function pin(
        string calldata title,
        string calldata content,
        string calldata category,
        uint256 duration
    ) external returns (uint256) {
        require(bytes(title).length > 0, "Title required");
        require(bytes(content).length > 0, "Content required");
        require(duration >= MIN_DURATION && duration <= MAX_DURATION, "Duration 1h-7d");
        uint256 id = posts.length;
        uint256 expiresAt = block.timestamp + duration;
        posts.push(Post(id, msg.sender, title, content, category, expiresAt, block.timestamp));
        totalPosts++;
        emit PostCreated(id, msg.sender, title, expiresAt);
        return id;
    }

    function getActive() external view returns (Post[] memory) {
        uint256 count;
        for (uint256 i = 0; i < posts.length; i++)
            if (posts[i].expiresAt > block.timestamp) count++;
        Post[] memory result = new Post[](count);
        uint256 j;
        for (uint256 i = posts.length; i > 0; i--)
            if (posts[i-1].expiresAt > block.timestamp) result[j++] = posts[i-1];
        return result;
    }

    function getAll(uint256 count) external view returns (Post[] memory) {
        uint256 len = posts.length;
        uint256 n = count > len ? len : count;
        Post[] memory result = new Post[](n);
        for (uint256 i = 0; i < n; i++) result[i] = posts[len - 1 - i];
        return result;
    }

    function total() external view returns (uint256) { return posts.length; }
}
