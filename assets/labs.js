/* 停止时由调度器的 onStop 同步还原按钮和各实验台的播放指示。 */
window.MusicLabs = {
  bindLoop(button, scheduler, stopLabel = '■ 停止') {
    button.addEventListener('click', () => {
      if (scheduler.isRunning()) {
        scheduler.stop();
      } else {
        scheduler.start();
        if (scheduler.isRunning()) button.textContent = stopLabel;
      }
    });
  },
};
