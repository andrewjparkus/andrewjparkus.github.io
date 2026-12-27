// Plays the recording in place of the photo. Without JavaScript the links go to YouTube.
const figure = document.querySelector('.recording');
figure.addEventListener('click', e => {
  const a = e.target.closest('a');
  if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const video = document.createElement('iframe');
  video.src = 'https://www.youtube-nocookie.com/embed/yORmpO_ru0o?autoplay=1';
  video.title = 'Ravel, Alborada del gracioso';
  video.allow = 'autoplay; fullscreen';
  figure.querySelector('img').parentElement.replaceWith(video);
  figure.classList.add('playing');
  figure.querySelector('figcaption a').remove();
  video.focus();
});
