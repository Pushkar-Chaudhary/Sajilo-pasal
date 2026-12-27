const WIDTHS = [240, 400, 640, 960, 1280];

// Only hosts that resize by URL get a srcset; any other image is used as given.
function resizer(src) {
  let url;
  try { url = new URL(src); } catch { return null; }
  if (url.hostname === 'images.unsplash.com') {
    return (width) => {
      const next = new URL(url);
      next.searchParams.set('auto', 'format');
      next.searchParams.set('fit', 'crop');
      next.searchParams.set('q', '70');
      next.searchParams.set('w', String(width));
      return next.href;
    };
  }
  if (url.hostname === 'res.cloudinary.com' && url.pathname.includes('/image/upload/')) {
    return (width) => src.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
  }
  return null;
}

export function responsiveImage(src) {
  const at = resizer(src);
  if (!at) return { src };
  return { src: at(640), srcSet: WIDTHS.map((width) => `${at(width)} ${width}w`).join(', ') };
}
