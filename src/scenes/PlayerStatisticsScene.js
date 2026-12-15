import Phaser from 'phaser';
import AnimatedBackground from '../ui/AnimatedBackground.js';
import Button from '../ui/Button.js';
import PlayerStatisticsManager from '../systems/PlayerStatisticsManager.js';
import AchievementManager from '../systems/AchievementManager.js';
import ProgressManager from '../systems/ProgressManager.js';
import GameModeProgressManager from '../systems/GameModeProgressManager.js';
import { GAME_MODES } from '../config/gameModes.js';

const COLORS = { panel: 0x101a2c, border: 0x334155, cyan: 0x22d3ee, green: 0x4ade80, yellow: 0xfbbf24 };
const fmt = value => Math.max(0, Math.floor(value ?? 0)).toLocaleString('en-US');
const duration = seconds => {
  let value = Math.max(0, Math.floor(seconds ?? 0));
  const h = Math.floor(value / 3600); value %= 3600;
  const m = Math.floor(value / 60), s = value % 60;
  return h ? `${h}h ${String(m).padStart(2,'0')}m` : m ? `${m}m ${String(s).padStart(2,'0')}s` : `${s}s`;
};

export default class PlayerStatisticsScene extends Phaser.Scene {
  constructor() { super('PlayerStatisticsScene'); }

  create() {
    this.backgroundEffect = new AnimatedBackground(this);
    this.page = 0;
    this.pages = ['OVERVIEW', 'CLASSIC', 'GAME MODES', 'ACTIVITY'];
    this.heading = this.add.text(0, 0, 'PLAYER STATISTICS', {
      fontFamily: 'Arial', fontSize: '29px', fontStyle: 'bold', color: '#22d3ee',
    }).setOrigin(0.5);
    this.subtitle = this.add.text(0, 0, 'Your personal gameplay records', {
      fontFamily: 'Arial', fontSize: '12px', color: '#94a3b8',
    }).setOrigin(0.5);
    this.pageTitle = this.add.text(0, 0, '', {
      fontFamily: 'Arial', fontSize: '14px', fontStyle: 'bold', color: '#fbbf24',
    }).setOrigin(0.5);
    this.grid = this.add.graphics();
    this.tiles = Array.from({ length: 12 }, () => ({
      label: this.add.text(0,0,'',{fontFamily:'Arial',fontSize:'11px',color:'#94a3b8',align:'center'}).setOrigin(0.5),
      value: this.add.text(0,0,'',{fontFamily:'Arial',fontSize:'23px',fontStyle:'bold',color:'#f8fafc',align:'center'}).setOrigin(0.5),
    }));
    this.note = this.add.text(0,0,'',{fontFamily:'Arial',fontSize:'10px',color:'#94a3b8',align:'center',wordWrap:{width:400}}).setOrigin(0.5);
    const button = (label, fn) => new Button(this,0,0,{
      text: label, width:100,height:34,fontSize:12,color:0x334155,hoverColor:0x475569,onClick:fn,
    });
    this.previous = button('‹ PREV', () => this.changePage(-1));
    this.next = button('NEXT ›', () => this.changePage(1));
    this.back = button('‹ MAIN MENU', () => this.goBack());
    for (const b of [this.previous,this.next,this.back]) b.on('pointerdown',(_,__,___,ev)=>ev?.stopPropagation());
    this.input.keyboard?.on('keydown-ESC', this.goBack, this);
    this.input.keyboard?.on('keydown-LEFT', this.handleLeft, this);
    this.input.keyboard?.on('keydown-RIGHT', this.handleRight, this);
    this.scale.on('resize',this.layout,this);
    this.events.once('shutdown',this.cleanup,this);
    this.render();
  }

  handleLeft() { this.changePage(-1); }
  handleRight() { this.changePage(1); }
  changePage(direction) {
    this.page = (this.page + direction + this.pages.length) % this.pages.length;
    this.render();
  }

  readData() {
    const personal = PlayerStatisticsManager.load();
    const classic = ProgressManager.getStats();
    const mode = GameModeProgressManager.getAllStats();
    const achievements = AchievementManager.summary();
    const streaks = AchievementManager.countStreaks(mode.dailyChallenges);
    const endless = mode.modes?.[GAME_MODES.ENDLESS] ?? {};
    const survival = mode.modes?.[GAME_MODES.SURVIVAL] ?? {};
    const time = mode.modes?.[GAME_MODES.TIME_ATTACK] ?? {};
    const daily = mode.modes?.[GAME_MODES.DAILY_CHALLENGE] ?? {};
    const row = (label,value) => ({label,value:String(value)});
    return [
      [
        row('GAMES PLAYED',fmt(personal.gamesPlayed)),row('TOTAL PLAYTIME',duration(personal.totalPlayTime)),
        row('BRICKS DESTROYED',fmt(personal.bricksDestroyed)),row('TOTAL POINTS EARNED',fmt(personal.totalScoreEarned)),
        row('POWER-UPS COLLECTED',fmt(personal.powerUpsCollected)),row('BALLS LOST',fmt(personal.ballsLost)),
        row('ACHIEVEMENTS',`${achievements.unlocked} / ${achievements.total}`),row('ACHIEVEMENT POINTS',fmt(achievements.points)),
      ],
      [
        row('LEVELS COMPLETED',`${classic.completedLevels} / 200`),row('STARS EARNED',`${classic.totalStars} / 600`),
        row('HIGHEST UNLOCKED',fmt(classic.highestUnlockedLevel)),row('BEST SCORES COMBINED',fmt(classic.totalScore)),
        row('CLASSIC RUNS PLAYED',fmt(personal.modeGames.classic)),row('CLASSIC COMPLETION',`${Math.round(classic.completedLevels / 200 * 100)}%`),
      ],
      [
        row('ENDLESS HIGH SCORE',fmt(endless.highScore)),row('ENDLESS RUNS',fmt(endless.gamesPlayed)),
        row('SURVIVAL HIGH SCORE',fmt(survival.highScore)),row('LONGEST SURVIVAL',duration(survival.longestRun)),
        row('TIME ATTACK 1 MIN',fmt(mode.timeAttackRecords?.[60]?.highScore)),row('TIME ATTACK 2 MIN',fmt(mode.timeAttackRecords?.[120]?.highScore)),
        row('TIME ATTACK 3 MIN',fmt(mode.timeAttackRecords?.[180]?.highScore)),row('TIME ATTACK 5 MIN',fmt(mode.timeAttackRecords?.[300]?.highScore)),
        row('DAILY HIGH SCORE',fmt(daily.highScore)),row('DAILY CHALLENGES WON',fmt(streaks.completed)),
      ],
      [
        row('ENDLESS PLAYTIME',duration(endless.totalPlayTime)),row('SURVIVAL PLAYTIME',duration(survival.totalPlayTime)),
        row('TIME ATTACK PLAYTIME',duration(time.totalPlayTime)),row('DAILY PLAYTIME',duration(daily.totalPlayTime)),
        row('DAILY CURRENT STREAK',`${streaks.current} days`),row('BEST DAILY STREAK',`${streaks.best} days`),
        row('MULTIBALL COLLECTED',fmt(personal.powerUpTypes.MULTIBALL)),row('MAGNETIC COLLECTED',fmt(personal.powerUpTypes.MAGNETIC_PADDLE)),
        row('CLASSIC GAMES',fmt(personal.modeGames.classic)),row('TOTAL POWER-UP TYPES',fmt(Object.keys(personal.powerUpTypes).length)),
      ],
    ];
  }

  render() { this.dataPages = this.readData(); this.layout(); }

  layout() {
    if (!this.heading) return;
    const w = this.scale.width, h = this.scale.height, cx = w/2;
    const short = h < 560;
    this.backgroundEffect?.resize();
    this.heading.setFontSize(w < 375 ? 22 : 29).setPosition(cx,short?22:34);
    this.subtitle.setPosition(cx,short?47:63);
    this.pageTitle.setText(`${this.pages[this.page]}   •   ${this.page+1} / ${this.pages.length}`)
      .setPosition(cx,short?76:101);
    const data = this.dataPages?.[this.page] ?? [];
    const landscape = w > h*1.3 && w >= 620;
    const cols = landscape ? 4 : w < 310 ? 1 : 2;
    const rows = Math.ceil(data.length/cols);
    const top = short ? 100 : 130;
    const bottom = short ? h-58 : h-83;
    const maxWidth = Math.min(w-22,landscape?950:540);
    const gap = short ? 6 : 10;
    const tileW = (maxWidth-(cols-1)*gap)/cols;
    const tileH = Math.max(25,Math.min(short?75:100,(bottom-top-(rows-1)*gap)/Math.max(1,rows)));
    const startX = cx-maxWidth/2;
    const startY = top+Math.max(0,((bottom-top)-(rows*tileH+(rows-1)*gap))/2);
    this.grid.clear();
    this.tiles.forEach((tile,i)=>{
      const item = data[i];
      tile.label.setVisible(Boolean(item));tile.value.setVisible(Boolean(item));
      if (!item) return;
      const col=i%cols,row=Math.floor(i/cols),x=startX+col*(tileW+gap),y=startY+row*(tileH+gap);
      this.grid.fillStyle(COLORS.panel,0.96).fillRoundedRect(x,y,tileW,tileH,9);
      this.grid.lineStyle(1,COLORS.border,0.8).strokeRoundedRect(x,y,tileW,tileH,9);
      tile.label.setText(item.label).setFontSize(tileH<52?8:10).setWordWrapWidth(tileW-10).setPosition(x+tileW/2,y+tileH*0.28);
      tile.value.setText(item.value).setFontSize(tileH<52?15:tileW<150?18:22)
        .setWordWrapWidth(tileW-10).setPosition(x+tileW/2,y+tileH*0.66);
    });
    const navY=h-(short?28:46);
    const bw=Math.max(80,Math.min(120,(w-35)/3-5));
    this.previous.resize(bw,short?29:37).setPosition(cx-bw-7,navY);
    this.back.resize(bw,short?29:37).setPosition(cx,navY);
    this.next.resize(bw,short?29:37).setPosition(cx+bw+7,navY);
    for(const b of [this.previous,this.next,this.back]) b.label.setFontSize(w<345?9:11);
    this.note.setText('General counters begin tracking when Phase 9 is installed. Existing level and mode records are preserved.');
    this.note.setWordWrapWidth(Math.max(100,w-22)).setPosition(cx,h-10).setVisible(!short && h>=610);
  }

  goBack() { this.scene.start('MainMenuScene'); }
  cleanup() {
    this.scale.off('resize',this.layout,this);
    this.input.keyboard?.off('keydown-ESC',this.goBack,this);
    this.input.keyboard?.off('keydown-LEFT',this.handleLeft,this);
    this.input.keyboard?.off('keydown-RIGHT',this.handleRight,this);
    this.backgroundEffect?.destroy();
  }
  update(_time,delta) { this.backgroundEffect?.update(delta); }
}
