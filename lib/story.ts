/** The site that holds the page-turning book «هكذا أصبحت». */
export const STORY_SITE = process.env.NEXT_PUBLIC_STORY_SITE ?? 'https://the-hollow-boy.vercel.app';

export const READ_URL = `${STORY_SITE}/?embed=1`;

/** The book on the shelf that can be read in full, at /read. */
export const READABLE_BOOK = 'b8';
