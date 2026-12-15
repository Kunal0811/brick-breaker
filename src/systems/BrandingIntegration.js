import BootScene from '../scenes/BootScene.js';
import LoadingScene from '../scenes/LoadingScene.js';
import MainMenuScene from '../scenes/MainMenuScene.js';
const KEY = 'brick-breaker-brand-logo';
const URL = import.meta.env.BASE_URL + 'assets/branding/game-logo.png';
function sync(scene, loading) {
  if (!scene.title || !scene.textures.exists(KEY)) return;
  if (!scene.brandLogo?.scene) scene.brandLogo = scene.add.image(0,0,KEY).setOrigin(.5).setDepth(2);
  const t = scene.title;
  const maxW = loading ? Math.min(scene.scale.width*.78, 440) : Math.min(t.width*1.35, scene.scale.width*.42 + (scene.scale.width <= scene.scale.height*1.3 ? scene.scale.width*.35 : 0), 440);
  const maxH = Math.min(t.height, loading ? scene.scale.height*.09 : scene.scale.height*.20);
  const scale = Math.min(maxW/1024, maxH/320);
  scene.brandLogo.setPosition(t.x,t.y).setScale(scale).setAlpha(t.alpha);
  t.setVisible(false);
}
export function installBranding() {
  const preload = BootScene.prototype.preload;
  BootScene.prototype.preload = function (...args) {
    preload.apply(this,args); this.load.image(KEY,URL);
  };
  for (const [Scene, loading] of [[LoadingScene,true],[MainMenuScene,false]]) {
    const layout = Scene.prototype.layout;
    Scene.prototype.layout = function (...args) { const result=layout.apply(this,args); sync(this,loading); return result; };
    const update = Scene.prototype.update;
    Scene.prototype.update = function (...args) { const result=update.apply(this,args); if(this.brandLogo?.scene && this.title?.scene) this.brandLogo.setAlpha(this.title.alpha); return result; };
  }
}
