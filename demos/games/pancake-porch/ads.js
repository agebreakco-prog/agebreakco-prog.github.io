/* ads.js - ad hook (no-op by default). This kit ships WITHOUT any ad SDK, keys or ids.
 *
 * The game calls two functions through the engine (gm.js):
 *   GM.ad()          -> an interstitial moment (shown after a game over, before the next round)
 *   GM.rewarded(cb)  -> player chose "watch ad for a bonus"; call cb() ONLY when the reward is earned
 *
 * Default: interstitial does nothing, rewarded grants the bonus immediately.
 * To plug in a network (AdSense for Games, AdinPlay, Poki, CrazyGames, GameMonetize, your own...), edit the
 * three functions below. Use AdsHook.pause()/resume() so the game loop and sound stop while an ad plays.
 */
(function () {
  const AdsHook = window.AdsHook = {
    pause() { GM.paused = true; },
    resume() { GM.paused = false; },
    interstitial(done) {            // TODO: call your SDK here, then call done()
      if (done) done();
    },
    rewarded(onReward, onFail) {    // TODO: call your SDK here; call onReward() only after a completed view
      if (onReward) onReward();
    },
  };
  GM.ad = function () { AdsHook.interstitial(); };
  GM.rewarded = function (cb) { AdsHook.rewarded(cb); };
})();
