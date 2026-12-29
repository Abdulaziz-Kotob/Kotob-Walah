/** The site that holds the page-turning book «هكذا أصبحت» and the book maker. */
export const STORY_SITE = process.env.NEXT_PUBLIC_STORY_SITE ?? 'https://the-hollow-boy.vercel.app';

export const READ_URL = `${STORY_SITE}/?embed=1`;
/** Opens with the book maker's form already showing: one idea in, an illustrated book out. */
export const WRITE_URL = `${STORY_SITE}/?embed=1&create=1`;

/** The book on the shelf that can be read in full, at /read. */
export const READABLE_BOOK = 'b8';
