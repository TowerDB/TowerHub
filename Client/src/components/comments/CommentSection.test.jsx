import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { formatNumericDate } from '../../utilities/content/date';
import { CurrentUserProvider } from '../providers/CurrentUserProvider';
import { ThemeProvider } from '../providers/ThemeProvider';
import { ToastProvider } from '../providers/ToastProvider';
import { CommentSection } from './CommentSection';

const listUrl = '/api/comments/guides/7';

const member = { id: 2, username: 'Vaton', avatarUrl: null, role: 'User', isBanned: false };

function comment(id, details = {}) {
  return {
    id,
    parentId: null,
    authorId: 1,
    author: 'Ravah',
    avatarUrl: null,
    body: `Comment ${id}`,
    publishedAt: '2026-10-01T09:00:00Z',
    updatedAt: null,
    canEdit: false,
    canDelete: false,
    ...details,
  };
}

// The first page of a flat list of comments, as the API sends it: each top-level comment with its
// first five replies. `total` and `count` can be given for a list that stands in for more.
function toPage(comments, { total, count } = {}) {
  const tops = comments.filter((item) => !item.parentId);
  return {
    items: tops.map((top) => {
      const replies = comments.filter((item) => item.parentId === top.id);
      return { comment: top, replies: replies.slice(0, 5), replyCount: replies.length };
    }),
    total: total ?? tops.length,
    count: count ?? comments.length,
  };
}

// Answers each request from `api`, keyed by method and path. The first page is listed from
// `comments`, and /api/users/me is signed out unless `me` is given.
function renderSection({ comments = [], page, me, api = {} } = {}) {
  const routes = {
    [`GET ${listUrl}?page=1`]: ok(page ?? toPage(comments)),
    'GET /api/users/me': me ? ok(me) : status(401),
    ...api,
  };
  vi.stubGlobal('fetch', vi.fn((url, options = {}) => (
    routes[`${options.method ?? 'GET'} ${url}`] ?? status(404)
  )()));
  render(
    <ThemeProvider>
      <ToastProvider>
        <CurrentUserProvider>
          <MemoryRouter>
            <CommentSection target="guides" targetId={7} />
          </MemoryRouter>
        </CurrentUserProvider>
      </ToastProvider>
    </ThemeProvider>,
  );
}

function ok(data, code = 200) {
  return () => Promise.resolve(Response.json(data, { status: code }));
}

function status(code) {
  return () => Promise.resolve(new Response(null, { status: code }));
}

function sentBody(method, url) {
  const [, options] = fetch.mock.calls.find(([calledUrl, calledOptions]) => (
    calledUrl === url && calledOptions?.method === method
  ));
  return JSON.parse(options.body);
}

function type(name, value) {
  fireEvent.change(screen.getByRole('textbox', { name }), { target: { value } });
}

// Presses a button in the form the box is in, since each comment has a Reply button of its own.
function submit(name, label) {
  const form = screen.getByRole('textbox', { name }).closest('form');
  fireEvent.click(within(form).getByRole('button', { name: label }));
}

describe('CommentSection', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });

  it('lists the comments with their authors and dates, and counts them', async () => {
    renderSection({ comments: [comment(1), comment(2, { author: 'Kasa', authorId: 3 })] });

    expect(await screen.findByText('Comment 1')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Comments (2)' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Kasa' })).toHaveAttribute('href', '/users/3');
    expect(screen.getAllByText(formatNumericDate('2026-10-01T09:00:00Z'))).toHaveLength(2);
  });

  it('shows replies under the comment they answer', async () => {
    renderSection({
      comments: [comment(1), comment(2), comment(3, { parentId: 1, body: 'An answer' })],
    });

    const answer = await screen.findByText('An answer');

    const threads = screen.getAllByRole('article');
    expect(threads).toHaveLength(3);
    expect(threads.indexOf(answer.closest('article'))).toBe(1);
  });

  it('marks a comment that was edited', async () => {
    renderSection({ comments: [comment(1, { updatedAt: '2026-10-02T09:00:00Z' })] });

    expect(await screen.findByText(/\(edited\)/)).toBeInTheDocument();
  });

  it('says so when there are no comments yet', async () => {
    renderSection();

    expect(await screen.findByText('No comments yet.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Comments (0)' })).toBeInTheDocument();
  });

  it('shows a skeleton while the comments load', () => {
    renderSection({ api: { [`GET ${listUrl}?page=1`]: () => new Promise(() => {}) } });

    expect(screen.getByRole('progressbar', { name: 'Loading comments' })).toBeInTheDocument();
  });

  it('asks a visitor who is signed out to sign in, and offers no box', async () => {
    renderSection({ comments: [comment(1)] });

    const link = await screen.findByRole('link', { name: 'Sign in' });
    expect(link.getAttribute('href')).toMatch(/^\/api\/auth\/discord\/login\?returnUrl=/);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reply' })).not.toBeInTheDocument();
  });

  it('sends someone with no username to choose one', async () => {
    renderSection({ comments: [comment(1)], me: { ...member, username: null } });

    const link = await screen.findByRole('link', { name: 'Choose a username' });
    expect(link).toHaveAttribute('href', '/profile');
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('tells someone who is banned why they can\'t comment', async () => {
    renderSection({ comments: [comment(1)], me: { ...member, isBanned: true } });

    expect(await screen.findByText('You can\'t comment while you\'re banned.')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('posts a comment, adds it to the list and clears the box', async () => {
    renderSection({
      me: member,
      api: {
        [`POST ${listUrl}`]: ok(comment(5, { author: 'Vaton', authorId: 2, body: 'Nice guide' }), 201),
      },
    });
    await screen.findByText('No comments yet.');

    type(/Add a comment/, '  Nice guide  ');
    fireEvent.click(screen.getByRole('button', { name: 'Post' }));

    expect(await screen.findByText('Nice guide')).toBeInTheDocument();
    expect(sentBody('POST', listUrl)).toEqual({ body: 'Nice guide', parentId: null });
    expect(screen.getByRole('textbox', { name: /Add a comment/ })).toHaveValue('');
    expect(screen.getByRole('heading', { name: 'Comments (1)' })).toBeInTheDocument();
  });

  it('won\'t post a blank comment, or one over 500 characters', async () => {
    renderSection({ me: member });
    await screen.findByText('No comments yet.');

    const box = screen.getByRole('textbox', { name: /Add a comment/ });
    expect(box).toHaveAttribute('maxlength', '500');
    expect(screen.getByRole('button', { name: 'Post' })).toBeDisabled();
    type(/Add a comment/, '   ');
    expect(screen.getByRole('button', { name: 'Post' })).toBeDisabled();
    type(/Add a comment/, 'Hello');
    expect(screen.getByRole('button', { name: 'Post' })).toBeEnabled();
    expect(screen.getByText('5/500')).toBeInTheDocument();
  });

  it('keeps the text and says why when the comment can\'t be posted', async () => {
    renderSection({
      me: member,
      api: { [`POST ${listUrl}`]: ok({ detail: 'You\'re doing that too fast.' }, 429) },
    });
    await screen.findByText('No comments yet.');
    type(/Add a comment/, 'Nice guide');

    fireEvent.click(screen.getByRole('button', { name: 'Post' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('You\'re doing that too fast.');
    expect(screen.getByRole('textbox', { name: /Add a comment/ })).toHaveValue('Nice guide');
    expect(screen.getByText('No comments yet.')).toBeInTheDocument();
  });

  it('replies to a comment, under it', async () => {
    renderSection({
      comments: [comment(1)],
      me: member,
      api: {
        [`POST ${listUrl}`]: ok(
          comment(5, { parentId: 1, author: 'Vaton', authorId: 2, body: 'Agreed' }),
          201,
        ),
      },
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Reply' }));
    type(/Reply to Ravah/, 'Agreed');
    submit(/Reply to Ravah/, 'Reply');

    await vi.waitFor(() => {
      expect(screen.queryByRole('textbox', { name: /Reply to/ })).not.toBeInTheDocument();
    });
    expect(screen.getByText('Agreed')).toBeInTheDocument();
    expect(sentBody('POST', listUrl)).toEqual({ body: 'Agreed', parentId: 1 });
  });

  it('sends a reply to a reply to the top-level comment', async () => {
    renderSection({
      comments: [comment(1), comment(2, { parentId: 1, author: 'Kasa', authorId: 3 })],
      me: member,
      api: { [`POST ${listUrl}`]: ok(comment(5, { parentId: 1, body: 'Thanks' }), 201) },
    });
    await screen.findByText('Comment 2');

    fireEvent.click(screen.getAllByRole('button', { name: 'Reply' })[1]);
    type(/Reply to Kasa/, 'Thanks');
    submit(/Reply to Kasa/, 'Reply');

    await vi.waitFor(() => {
      expect(screen.queryByRole('textbox', { name: /Reply to/ })).not.toBeInTheDocument();
    });
    expect(screen.getByText('Thanks')).toBeInTheDocument();
    expect(sentBody('POST', listUrl).parentId).toBe(1);
  });

  it('offers Edit and Delete only on comments the reader can change', async () => {
    renderSection({
      comments: [comment(1, { canEdit: true, canDelete: true }), comment(2)],
      me: member,
    });

    await screen.findByText('Comment 2');

    expect(screen.getAllByRole('button', { name: 'Edit' })).toHaveLength(1);
    expect(screen.getAllByRole('button', { name: 'Delete' })).toHaveLength(1);
  });

  it('offers an admin Delete but not Edit on someone else\'s comment', async () => {
    renderSection({ comments: [comment(1, { canDelete: true })], me: { ...member, role: 'Admin' } });

    await screen.findByText('Comment 1');

    expect(screen.getByRole('button', { name: 'Delete' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
  });

  it('reports someone else\'s comment after confirming, and remembers it in this browser', async () => {
    renderSection({
      comments: [comment(1)],
      me: member,
      api: { 'POST /api/reports/guidecomments/1': status(204) },
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Report' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Report' }));

    expect(await screen.findByText('Thanks. An admin will look at this comment.')).toBeInTheDocument();
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.queryByRole('button', { name: 'Report' })).not.toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('towerhub.reports'))).toEqual(['2/GuideComments/1']);
  });

  it('offers no report on a comment this browser reported before, for the same user only', async () => {
    localStorage.setItem('towerhub.reports', JSON.stringify(['2/GuideComments/1', '9/GuideComments/2']));
    renderSection({ comments: [comment(1), comment(2)], me: member });

    const reportButton = await screen.findByRole('button', { name: 'Report' });

    expect(screen.getAllByRole('button', { name: 'Report' })).toHaveLength(1);
    expect(within(reportButton.closest('article')).getByText('Comment 2')).toBeInTheDocument();
  });

  it('offers no report on the reader\'s own comment, or to an admin who can delete it', async () => {
    renderSection({
      comments: [comment(1, { authorId: 2, canDelete: true }), comment(2, { canDelete: true })],
      me: { ...member, role: 'Admin' },
    });

    await screen.findByText('Comment 2');

    expect(screen.queryByRole('button', { name: 'Report' })).not.toBeInTheDocument();
  });

  it('offers no report while the reader is banned', async () => {
    renderSection({ comments: [comment(1)], me: { ...member, isBanned: true } });

    await screen.findByText('Comment 1');

    expect(screen.queryByRole('button', { name: 'Report' })).not.toBeInTheDocument();
  });

  it('edits a comment in place', async () => {
    renderSection({
      comments: [comment(1, { canEdit: true, authorId: 2, author: 'Vaton' })],
      me: member,
      api: {
        [`PUT ${listUrl}/1`]: ok(comment(1, {
          body: 'Better',
          updatedAt: '2026-10-02T09:00:00Z',
          canEdit: true,
        })),
      },
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    const box = screen.getByRole('textbox', { name: 'Edit your comment' });
    expect(box).toHaveValue('Comment 1');
    expect(screen.getByRole('button', { name: 'Save' })).toBeDisabled();
    fireEvent.change(box, { target: { value: 'Better' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await vi.waitFor(() => {
      expect(screen.queryByRole('textbox', { name: 'Edit your comment' })).not.toBeInTheDocument();
    });
    expect(screen.getByText('Better')).toBeInTheDocument();
    expect(sentBody('PUT', `${listUrl}/1`)).toEqual({ body: 'Better' });
    expect(screen.getByText(/\(edited\)/)).toBeInTheDocument();
  });

  it('leaves the comment alone when editing is cancelled', async () => {
    renderSection({ comments: [comment(1, { canEdit: true })], me: member });

    fireEvent.click(await screen.findByRole('button', { name: 'Edit' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.getByText('Comment 1')).toBeInTheDocument();
    expect(screen.queryByRole('textbox', { name: 'Edit your comment' })).not.toBeInTheDocument();
  });

  it('deletes a comment with no replies after confirming', async () => {
    renderSection({
      comments: [comment(1, { canDelete: true }), comment(2)],
      me: member,
      api: { [`DELETE ${listUrl}/1`]: ok({ removed: 1 }) },
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));

    await vi.waitFor(() => expect(screen.queryByText('Comment 1')).not.toBeInTheDocument());
    expect(screen.getByText('Comment 2')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Comments (1)' })).toBeInTheDocument();
  });

  it('removes a deleted top-level comment along with its replies', async () => {
    renderSection({
      comments: [comment(1, { canDelete: true }), comment(2, { parentId: 1 }), comment(3)],
      me: member,
      api: { [`DELETE ${listUrl}/1`]: ok({ removed: 2 }) },
    });

    fireEvent.click((await screen.findAllByRole('button', { name: 'Delete' }))[0]);
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));

    await vi.waitFor(() => expect(screen.queryByText('Comment 1')).not.toBeInTheDocument());
    expect(screen.queryByText('Comment 2')).not.toBeInTheDocument();
    expect(screen.getByText('Comment 3')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Comments (1)' })).toBeInTheDocument();
  });

  it('keeps the comment when it can\'t be deleted', async () => {
    renderSection({
      comments: [comment(1, { canDelete: true })],
      me: member,
      api: { [`DELETE ${listUrl}/1`]: status(404) },
    });

    fireEvent.click(await screen.findByRole('button', { name: 'Delete' }));
    fireEvent.click(within(await screen.findByRole('dialog')).getByRole('button', { name: 'Delete' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Try again later.');
    expect(screen.getByText('Comment 1')).toBeInTheDocument();
  });

  it('shows the first five replies, and loads the next on See more', async () => {
    const replies = Array.from({ length: 8 }, (_, index) => comment(10 + index, {
      parentId: 1,
      body: `Reply ${index}`,
      publishedAt: `2026-10-02T09:0${index}:00Z`,
    }));
    renderSection({
      comments: [comment(1), ...replies],
      api: { [`GET ${listUrl}/1/replies?skip=5`]: ok(replies.slice(5)) },
    });

    expect(await screen.findByText('Reply 4')).toBeInTheDocument();
    expect(screen.queryByText('Reply 5')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'See more' }));

    expect(await screen.findByText('Reply 7')).toBeInTheDocument();
    expect(screen.getAllByText(/^Reply \d$/)).toHaveLength(8);
    expect(screen.queryByRole('button', { name: 'See more' })).not.toBeInTheDocument();
  });

  it('offers no See more when a thread is fully shown', async () => {
    renderSection({ comments: [comment(1), comment(2, { parentId: 1 })] });

    await screen.findByText('Comment 2');

    expect(screen.queryByRole('button', { name: 'See more' })).not.toBeInTheDocument();
  });

  it('pages through the top-level comments', async () => {
    renderSection({
      page: toPage([comment(1)], { total: 25, count: 25 }),
      api: {
        [`GET ${listUrl}?page=2`]: ok(toPage([comment(11, { body: 'On page two' })], { total: 25, count: 25 })),
      },
    });

    await screen.findByText('Comment 1');
    expect(screen.getByRole('heading', { name: 'Comments (25)' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Go to page 2' }));

    expect(await screen.findByText('On page two')).toBeInTheDocument();
    expect(screen.queryByText('Comment 1')).not.toBeInTheDocument();
  });

  it('shows no page controls when everything fits on one page', async () => {
    renderSection({ comments: [comment(1)] });

    await screen.findByText('Comment 1');

    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
  });

  it('goes back to the first page to show a comment just posted', async () => {
    const posted = comment(99, { author: 'Vaton', authorId: 2, body: 'Newest' });
    let firstPageLoads = 0;
    renderSection({
      me: member,
      api: {
        [`POST ${listUrl}`]: ok(posted, 201),
        // The first page lists the new comment the second time it is asked for.
        [`GET ${listUrl}?page=1`]: () => Promise.resolve(Response.json(
          firstPageLoads++ === 0
            ? toPage([comment(1)], { total: 25, count: 25 })
            : toPage([posted, comment(1)], { total: 26, count: 26 }),
        )),
        [`GET ${listUrl}?page=2`]: ok(toPage([comment(11)], { total: 25, count: 25 })),
      },
    });
    await screen.findByText('Comment 1');
    fireEvent.click(screen.getByRole('button', { name: 'Go to page 2' }));
    await screen.findByText('Comment 11');

    type(/Add a comment/, 'Newest');
    fireEvent.click(screen.getByRole('button', { name: 'Post' }));

    expect(await screen.findByText('Comment 1')).toBeInTheDocument();
    expect(screen.getByText('Newest')).toBeInTheDocument();
    expect(screen.queryByText('Comment 11')).not.toBeInTheDocument();
    // The new comment is first.
    expect(screen.getAllByRole('article')[0]).toHaveTextContent('Newest');
  });
});
