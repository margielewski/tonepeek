const audio = document.querySelector("audio");
const playbackError = document.querySelector<HTMLElement>(".playback-error");

audio?.addEventListener("error", (): void => {
  if (playbackError) {
    playbackError.hidden = false;
  }
});
