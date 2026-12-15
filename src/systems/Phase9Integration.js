import GameScene from '../scenes/GameScene.js';
import TimeAttackScene from '../scenes/TimeAttackScene.js';
import MainMenuScene from '../scenes/MainMenuScene.js';
import PowerUpManager from './PowerUpManager.js';
import ProgressManager from './ProgressManager.js';
import GameModeProgressManager from './GameModeProgressManager.js';
import PlayerStatisticsManager from './PlayerStatisticsManager.js';
import AchievementManager from './AchievementManager.js';
import AchievementToast from '../ui/AchievementToast.js';
import PlayerStatisticsScene from '../scenes/PlayerStatisticsScene.js';
import AchievementsScene from '../scenes/AchievementsScene.js';
import Button from '../ui/Button.js';
import { GAME_MODES } from '../config/gameModes.js';

// Installs Phase 9 without replacing any of your working gameplay, audio,
// brick generation or save-manager files. All scene hooks are installed once.
let installed = false;
let activeScene = null;

function activeGameplay(scene) {
  return Boolean(scene?.sys?.isActive?.() && !scene.isLeaving && scene.gameState);
}

function notifyIfUnlocked(scene = activeScene) {
  const handler = achievement => {
    if (!activeGameplay(scene)) return;
    if (!scene.__phase9Toast) scene.__phase9Toast = new AchievementToast(scene);
    scene.__phase9Toast.enqueue(achievement);
  };
  AchievementManager.sync(handler);
}

function installGameplayHooks() {
  const originalCreate = GameScene.prototype.create;
  GameScene.prototype.create = function (...args) {
    this.__phase9Started = false;
    this.__phase9TimeRemainder = 0;
    this.__phase9Toast = null;
    activeScene = this;
    return originalCreate.apply(this,args);
  };

  const originalHandleAction = GameScene.prototype.handleAction;
  GameScene.prototype.handleAction = function (...args) {
    const result = originalHandleAction.apply(this,args);
    if (!this.__phase9Started && !this.isLeaving && this.gameState?.isPlaying()) {
      this.__phase9Started = true;
      PlayerStatisticsManager.recordStart(this.mode ?? GAME_MODES.CLASSIC);
      notifyIfUnlocked(this);
    }
    return result;
  };

  const originalProcess = GameScene.prototype.processBrickDestruction;
  GameScene.prototype.processBrickDestruction = function (destruction) {
    const before = this.gameState?.score ?? 0;
    const wasPlaying = this.gameState?.isPlaying() ?? false;
    const result = originalProcess.call(this,destruction);
    if (wasPlaying && destruction?.destroyedCount > 0 && this.__phase9Started) {
      const scoreGain = Math.max(0,(this.gameState?.score ?? 0)-before);
      PlayerStatisticsManager.recordBricks(destruction.destroyedCount,scoreGain);
      notifyIfUnlocked(this);
    }
    return result;
  };

  const originalLoseLife = GameScene.prototype.loseLife;
  GameScene.prototype.loseLife = function (...args) {
    const active = this.__phase9Started && this.gameState?.isPlaying();
    const result = originalLoseLife.apply(this,args);
    if (active) PlayerStatisticsManager.recordBallLost();
    return result;
  };
  // Time Attack has a custom unlimited-life respawn method.
  const originalTimeAttackLoseLife = TimeAttackScene.prototype.loseLife;
  TimeAttackScene.prototype.loseLife = function (...args) {
    const active = this.__phase9Started && this.gameState?.isPlaying() && !this.timerFinished;
    const result = originalTimeAttackLoseLife.apply(this,args);
    if (active) PlayerStatisticsManager.recordBallLost();
    return result;
  };

  const originalUpdate = GameScene.prototype.update;
  GameScene.prototype.update = function (time,delta) {
    const counting = this.__phase9Started && !this.isLeaving && !this.isPaused &&
      !this.levelIntroActive && !this.transitions?.isBusy() && this.gameState?.isPlaying();
    const result = originalUpdate.call(this,time,delta);
    if (counting) {
      this.__phase9TimeRemainder += Math.max(0,Math.min(delta,1000));
      if (this.__phase9TimeRemainder >= 5000) {
        const whole = Math.floor(this.__phase9TimeRemainder/1000)*1000;
        this.__phase9TimeRemainder -= whole;
        PlayerStatisticsManager.recordPlayTime(whole);
        notifyIfUnlocked(this);
      }
    }
    return result;
  };

  const flushTime = scene => {
    if (!scene.__phase9Started) return;
    const whole = Math.floor((scene.__phase9TimeRemainder ?? 0)/1000)*1000;
    scene.__phase9TimeRemainder -= whole;
    if (whole > 0) PlayerStatisticsManager.recordPlayTime(whole);
    notifyIfUnlocked(scene);
  };

  const originalShowResult = GameScene.prototype.showResult;
  GameScene.prototype.showResult = function (...args) {
    flushTime(this);
    return originalShowResult.apply(this,args);
  };

  const originalShutdown = GameScene.prototype.handleShutdown;
  GameScene.prototype.handleShutdown = function (...args) {
    flushTime(this);
    if (activeScene === this) activeScene = null;
    return originalShutdown.apply(this,args);
  };

  const originalActivate = PowerUpManager.prototype.activate;
  PowerUpManager.prototype.activate = function (type,...args) {
    const shouldCount = this.scene?.__phase9Started && this.scene.gameState?.isPlaying() &&
      this.isPowerUpAllowed(type);
    const result = originalActivate.call(this,type,...args);
    if (shouldCount) {
      PlayerStatisticsManager.recordPowerUp(type);
      notifyIfUnlocked(this.scene);
    }
    return result;
  };

  const originalCompleteLevel = ProgressManager.completeLevel;
  ProgressManager.completeLevel = function (...args) {
    const result = originalCompleteLevel.apply(this,args);
    if (result?.saved) notifyIfUnlocked();
    return result;
  };

  const originalRecordRun = GameModeProgressManager.recordRun;
  GameModeProgressManager.recordRun = function (...args) {
    const result = originalRecordRun.apply(this,args);
    if (result?.saved) notifyIfUnlocked();
    return result;
  };
}

function installMainMenuHooks() {
  const originalButtons = MainMenuScene.prototype.createButtons;
  MainMenuScene.prototype.createButtons = function (...args) {
    originalButtons.apply(this,args);
    this.playerStatsButton = new Button(this,0,0,{
      text:'STATISTICS',color:0x0e7490,hoverColor:0x0891b2,fontSize:16,
      onClick:()=>this.navigateTo('PlayerStatisticsScene'),
    });
    this.achievementsButton = new Button(this,0,0,{
      text:'ACHIEVEMENTS',color:0x92400e,hoverColor:0xb45309,fontSize:16,
      onClick:()=>this.navigateTo('AchievementsScene'),
    });
    this.menuButtons.splice(this.menuButtons.indexOf(this.settingsButton),0,
      this.playerStatsButton,this.achievementsButton);
  };

  // Reflow all SIX buttons; the original menu assumes four and would let the
  // new buttons spill beyond the bottom of short mobile screens.
  const originalPortrait = MainMenuScene.prototype.layoutPortrait;
  MainMenuScene.prototype.layoutPortrait = function (width,height,centerX) {
    originalPortrait.call(this,width,height,centerX);
    const short=height<580;
    const headingY=Math.max(29,Math.min(short?46:height*0.13,height*0.18));
    this.title.setFontSize(Math.max(22,Math.min(width*0.13,short?37:58))).setPosition(centerX,headingY);
    this.subtitle.setFontSize(short?10:12).setPosition(centerX,headingY+this.title.height/2+8);
    const firstY=this.subtitle.y+(short?23:36);
    const reserved=height-firstY-18;
    const gap=short?5:9;
    const buttonH=Math.max(25,Math.min(short?36:48,(reserved-(this.menuButtons.length-1)*gap)/this.menuButtons.length));
    const buttonW=Math.min(Math.max(135,width-30),340);
    this.menuButtons.forEach((button,index)=>{
      button.resize(buttonW,buttonH).setPosition(centerX,firstY+index*(buttonH+gap));
      button.label.setFontSize(short?11:15);
    });
    const end=firstY+(this.menuButtons.length-1)*(buttonH+gap)+buttonH/2;
    const statsY=end+buttonH/2+12;
    const statsH=height>=790?105:85;
    this.layoutStatistics(centerX,statsY,buttonW,statsH);
    this.setStatisticsVisible(statsY+statsH<height-20);
  };

  const originalLandscape = MainMenuScene.prototype.layoutLandscape;
  MainMenuScene.prototype.layoutLandscape = function (width,height) {
    originalLandscape.call(this,width,height);
    const short=height<440;
    const content=Math.min(width-30,1000);
    const left=(width-content)/2;
    const leftX=left+content*0.25,rightX=left+content*0.75;
    const gap=short?5:9;
    const buttonH=Math.max(25,Math.min(short?39:49,(height-35-gap*5)/6));
    const buttonW=Math.min(content*0.42,335);
    const groupH=buttonH*6+gap*5;
    const top=(height-groupH)/2+buttonH/2;
    this.menuButtons.forEach((b,i)=>{
      b.resize(buttonW,buttonH).setPosition(rightX,top+i*(buttonH+gap));
      b.label.setFontSize(short?12:16);
    });
    this.title.setFontSize(Math.min(content*0.085,short?42:65)).setPosition(leftX,height*0.27);
    this.subtitle.setPosition(leftX,this.title.y+this.title.height/2+8).setFontSize(short?10:12);
    const statsY=this.subtitle.y+16;
    const statsH=Math.max(70,Math.min(112,height-statsY-22));
    this.layoutStatistics(leftX,statsY,buttonW,statsH);
    this.setStatisticsVisible(statsY+statsH<height-12);
  };
}

export function installPhase9(gameConfig) {
  if (installed) return;
  installed = true;
  if (!Array.isArray(gameConfig.scene)) {
    throw new Error('[Phase9] Game config must contain a scene array.');
  }
  gameConfig.scene.push(PlayerStatisticsScene,AchievementsScene);
  // Silent initial sync awards achievements already earned from older
  // Classic/mode records, without flooding the screen with notifications.
  AchievementManager.sync();
  installGameplayHooks();
  installMainMenuHooks();
  console.info('[Phase9] Personal statistics and achievements enabled (no backend).');
}
