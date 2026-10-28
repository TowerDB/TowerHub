// Comment utilities so we can map responses from the API without having to re-fetch
// Re-fetching would cause us to lose the expanded subsections

// Must match CommentRequest.MaxBodyLength on the server.
export const maxCommentLength = 500;

// Must match CommentAccessor.PageSize on the server.
export const commentPageSize = 10;

// Marks each thread of a page as it came from the server.
export function readPage(page) {
  return {
    ...page,
    items: page.items.map((thread) => ({ ...thread, loaded: thread.replies.length })),
  };
}

// Adds a comment the server saved. A top-level comment goes first, as the newest come first, so
// this is for the first page, where the one it pushes off the end now belongs to the next page.
export function addComment(page, comment) {
  return comment.parentId
    ? {
        ...mapThread(page, comment.parentId, (thread) => ({
          ...thread,
          replies: [...thread.replies, comment],
          replyCount: thread.replyCount + 1,
        })),
        count: page.count + 1,
      }
    : {
        items: [{ comment, replies: [], replyCount: 0, loaded: 0 }, ...page.items]
          .slice(0, commentPageSize),
        total: page.total + 1,
        count: page.count + 1,
      };
}

// Swaps in a comment the server edited.
export function replaceComment(page, updated) {
  return {
    ...page,
    items: page.items.map((thread) => (
      thread.comment.id === updated.id
        ? { ...thread, comment: updated }
        : {
            ...thread,
            replies: thread.replies.map((reply) => (reply.id === updated.id ? updated : reply)),
          }
    )),
  };
}

// Adds the next replies to a thread, in order and without any it already has.
export function addReplies(page, parentId, more) {
  return mapThread(page, parentId, (thread) => {
    const known = new Set(thread.replies.map((reply) => reply.id));
    const replies = [...thread.replies, ...more.filter((reply) => !known.has(reply.id))];
    replies.sort((a, b) => new Date(a.publishedAt) - new Date(b.publishedAt) || a.id - b.id);
    return { ...thread, replies, loaded: thread.loaded + more.length };
  });
}

// Takes out a deleted comment and the replies that answered it, as the server did. `removed` is
// how many comments that was, which includes replies that haven't been loaded.
export function removeComment(page, id, removed) {
  const thread = page.items.find((item) => item.comment.id === id);
  if (thread) {
    return {
      items: page.items.filter((item) => item.comment.id !== id),
      total: page.total - 1,
      count: page.count - removed,
    };
  }

  return {
    ...mapThreadHolding(page, id, (holder) => {
      const gone = answeredBy(holder.replies, id);
      const goneFromLoaded = holder.replies.slice(0, holder.loaded)
        .filter((reply) => gone.has(reply.id)).length;
      return {
        ...holder,
        replies: holder.replies.filter((reply) => !gone.has(reply.id)),
        replyCount: holder.replyCount - removed,
        loaded: holder.loaded - goneFromLoaded,
      };
    }),
    count: page.count - removed,
  };
}

// The Ids of a reply and of every reply that answers it, and answers those in turn.
function answeredBy(replies, id) {
  const gone = new Set([id]);
  let grew = true;
  while (grew) {
    grew = false;
    replies.forEach((reply) => {
      if (reply.replyToId !== reply.parentId && gone.has(reply.replyToId) && !gone.has(reply.id)) {
        gone.add(reply.id);
        grew = true;
      }
    });
  }

  return gone;
}

function mapThread(page, id, change) {
  return {
    ...page,
    items: page.items.map((thread) => (thread.comment.id === id ? change(thread) : thread)),
  };
}

// Changes the thread that has a reply with this Id.
function mapThreadHolding(page, replyId, change) {
  return {
    ...page,
    items: page.items.map((thread) => (
      thread.replies.some((reply) => reply.id === replyId) ? change(thread) : thread
    )),
  };
}
