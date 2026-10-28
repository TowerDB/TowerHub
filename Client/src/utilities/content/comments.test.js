import { describe, expect, it } from 'vitest';
import { addComment, addReplies, readPage, removeComment, replaceComment } from './comments';

function comment(id, parentId = null, details = {}) {
  return {
    id,
    parentId,
    authorId: 1,
    author: 'Ravah',
    avatarUrl: null,
    body: `Comment ${id}`,
    publishedAt: `2026-10-01T09:0${id}:00Z`,
    canEdit: true,
    canDelete: true,
    ...details,
  };
}

function thread(top, replies = [], replyCount = replies.length) {
  return { comment: top, replies, replyCount, loaded: replies.length };
}

function pageOf(...items) {
  return { items, total: items.length, count: items.length };
}

describe('readPage', () => {
  it('counts the replies each thread came with as loaded', () => {
    const page = readPage({
      items: [{ comment: comment(1), replies: [comment(2, 1)], replyCount: 4 }],
      total: 1,
      count: 5,
    });

    expect(page.items[0].loaded).toBe(1);
  });
});

describe('addComment', () => {
  it('adds a top-level comment first and counts it', () => {
    const page = addComment(pageOf(thread(comment(1))), comment(2));

    expect(page.items.map((item) => item.comment.id)).toEqual([2, 1]);
    expect([page.total, page.count]).toEqual([2, 2]);
  });

  it('keeps a full first page to a page, as the oldest moves to the next', () => {
    const items = Array.from({ length: 10 }, (_, index) => thread(comment(index + 1)));

    const page = addComment(pageOf(...items), comment(11));

    expect(page.items).toHaveLength(10);
    expect(page.items[0].comment.id).toBe(11);
    expect(page.items[9].comment.id).toBe(9);
    expect(page.total).toBe(11);
  });

  it('adds a reply to its thread without changing how many came from the server', () => {
    const page = addComment(pageOf(thread(comment(1), [], 3)), comment(2, 1));

    expect(page.items[0].replies.map((reply) => reply.id)).toEqual([2]);
    expect(page.items[0].replyCount).toBe(4);
    expect(page.items[0].loaded).toBe(0);
    expect([page.total, page.count]).toEqual([1, 2]);
  });
});

describe('replaceComment', () => {
  it('swaps in an edited reply', () => {
    const page = replaceComment(
      pageOf(thread(comment(1), [comment(2, 1)])),
      comment(2, 1, { body: 'Better' }),
    );

    expect(page.items[0].replies[0].body).toBe('Better');
  });
});

describe('addReplies', () => {
  it('adds the next replies in order, skipping any already shown', () => {
    const page = addReplies(
      pageOf(thread(comment(1), [comment(2, 1), comment(4, 1)], 4)),
      1,
      [comment(3, 1), comment(4, 1)],
    );

    expect(page.items[0].replies.map((reply) => reply.id)).toEqual([2, 3, 4]);
    expect(page.items[0].loaded).toBe(4);
  });
});

describe('removeComment', () => {
  it('drops a top-level comment with no replies', () => {
    const page = removeComment(pageOf(thread(comment(1)), thread(comment(2))), 2, 1);

    expect(page.items.map((item) => item.comment.id)).toEqual([1]);
    expect([page.total, page.count]).toEqual([1, 1]);
  });

  it('drops a top-level comment with all its replies, counting what the server removed', () => {
    const page = removeComment(
      {
        ...pageOf(thread(comment(1), [comment(2, 1), comment(3, 1)], 5), thread(comment(4))),
        count: 7,
      },
      1,
      6,
    );

    expect(page.items.map((item) => item.comment.id)).toEqual([4]);
    expect([page.total, page.count]).toEqual([1, 1]);
  });

  it('drops a reply and counts one fewer in its thread', () => {
    const page = removeComment(pageOf(thread(comment(1), [comment(2, 1), comment(3, 1)], 5)), 2, 1);

    expect(page.items[0].replies.map((reply) => reply.id)).toEqual([3]);
    expect(page.items[0].replyCount).toBe(4);
    expect(page.items[0].loaded).toBe(1);
  });

  it('drops the replies that answer a reply too, and those that answer them', () => {
    const replies = [
      comment(2, 1),
      comment(3, 1, { replyToId: 2 }),
      comment(4, 1, { replyToId: 3 }),
      comment(5, 1, { replyToId: 1 }),
    ];

    const page = removeComment(pageOf(thread(comment(1), replies, 6)), 2, 4);

    expect(page.items[0].replies.map((reply) => reply.id)).toEqual([5]);
    expect(page.items[0].replyCount).toBe(2);
    expect(page.items[0].loaded).toBe(1);
  });
});
