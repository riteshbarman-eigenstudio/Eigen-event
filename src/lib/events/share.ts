/** Share-dialog addresses. The networks read the title and image from the page's own tags. */
export function shareLinks(url: string, title: string) {
  const u = encodeURIComponent(url);
  return [
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${u}` },
    { label: "WhatsApp", href: `https://wa.me/?text=${encodeURIComponent(title)}%20${u}` },
    { label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${u}` },
  ];
}
