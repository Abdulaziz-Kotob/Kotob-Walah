'use client';
// A search result, a phone icon, a bookmark or a typed address can land straight on the sign-in page. Those visitors start at the front page instead.
// It runs before anything shows, and only when the browser itself loads the page: links on our pages, refresh, back and ?next= stay.
const START = `(function(){var n=performance.getEntriesByType('navigation')[0];if(document.referrer.indexOf(location.origin+'/')!==0&&!location.search&&!location.hash&&(!n||n.type==='navigate'))location.replace('/')})()`;

export default function StartAtFront() {
  // plain text in the browser, because React warns about scripts it draws itself (see Next's guide "Preventing Flash")
  return <script type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: START }} />;
}
