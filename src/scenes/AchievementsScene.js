import Phaser from 'phaser';
import Button from '../ui/Button.js';
import AnimatedBackground from '../ui/AnimatedBackground.js';
import AchievementManager from '../systems/AchievementManager.js';
import { ACHIEVEMENT_TIERS } from '../config/achievementDefinitions.js';

const FILTERS = ['ALL','BRONZE','SILVER','GOLD','PLATINUM'];

export default class AchievementsScene extends Phaser.Scene {
  constructor() { super('AchievementsScene'); }

  create() {
    this.backgroundEffect = new AnimatedBackground(this);
    this.filter = 'ALL';
    this.page = 0;
    this.achievements = AchievementManager.getAll();
    const text = (message,size,color) => this.add.text(0,0,message,{
      fontFamily:'Arial',fontSize:`${size}px`,fontStyle:'bold',color,align:'center',
    }).setOrigin(0.5);
    this.title = text('ACHIEVEMENTS',28,'#fbbf24');
    this.summaryText = text('',12,'#94a3b8');
    this.pageText = text('',11,'#cbd5e1');
    this.listBackground = this.add.graphics();
    this.rows = Array.from({length:8},()=>({
      title: text('',15,'#ffffff'),
      description: text('',11,'#cbd5e1'),
      progress: text('',10,'#94a3b8'),
      date: text('',9,'#4ade80'),
    }));
    const button = (message,onClick) => new Button(this,0,0,{
      text:message,width:115,height:35,fontSize:12,color:0x334155,hoverColor:0x475569,onClick,
    });
    this.filterButtons = FILTERS.map(filter=>button(filter,()=>{
      this.filter=filter;this.page=0;this.render();
    }));
    this.prev=button('‹ PREV',()=>this.shiftPage(-1));
    this.next=button('NEXT ›',()=>this.shiftPage(1));
    this.back=button('‹ MAIN MENU',()=>this.goBack());
    for(const b of [...this.filterButtons,this.prev,this.next,this.back])
      b.on('pointerdown',(_,__,___,ev)=>ev?.stopPropagation());
    this.input.keyboard?.on('keydown-ESC',this.goBack,this);
    this.input.keyboard?.on('keydown-LEFT',this.left,this);
    this.input.keyboard?.on('keydown-RIGHT',this.right,this);
    this.scale.on('resize',this.layout,this);
    this.events.once('shutdown',this.cleanup,this);
    this.render();
  }

  left(){this.shiftPage(-1);}
  right(){this.shiftPage(1);}
  filtered(){return this.achievements.filter(a=>this.filter==='ALL'||a.tier.toUpperCase()===this.filter);}
  pageSize(){
    const w=this.scale.width,h=this.scale.height;
    const maxRows=h<430?2:h<580?3:h<760?4:5;
    return w>=650&&w>h*1.15 ? Math.min(8,maxRows*2) : maxRows;
  }
  shiftPage(amount){
    const pages=Math.max(1,Math.ceil(this.filtered().length/this.pageSize()));
    this.page=(this.page+amount+pages)%pages;
    this.render();
  }
  render(){this.achievements=AchievementManager.getAll();this.layout();}

  layout(){
    if(!this.title)return;
    const w=this.scale.width,h=this.scale.height,cx=w/2;
    const compact=h<600;
    this.backgroundEffect?.resize();
    this.title.setFontSize(w<340?23:28).setPosition(cx,compact?21:32);
    const summary=AchievementManager.summary();
    this.summaryText.setText(`${summary.unlocked} / ${summary.total} unlocked  •  ${summary.points} points  •  ${summary.percentage}%`)
      .setPosition(cx,compact?46:60);
    const filterY=compact?73:97;
    const gap=4, margin=8;
    const filterWidth=Math.min(116,(w-margin*2-gap*(FILTERS.length-1))/FILTERS.length);
    const firstX=cx-(filterWidth*FILTERS.length+gap*(FILTERS.length-1))/2+filterWidth/2;
    this.filterButtons.forEach((button,i)=>{
      const active=FILTERS[i]===this.filter;
      button.resize(filterWidth,compact?25:31).setPosition(firstX+i*(filterWidth+gap),filterY);
      button.label.setFontSize(w<370?8:10);
      button.setAlpha(active?1:0.65);
    });
    const filtered=this.filtered();
    const size=this.pageSize();
    const pages=Math.max(1,Math.ceil(filtered.length/size));
    this.page=Math.min(this.page,pages-1);
    const visible=filtered.slice(this.page*size,this.page*size+size);
    const landscape=w>=650&&w>h*1.15;
    const columns=landscape?2:1;
    const rows=Math.ceil(size/columns);
    const top=compact?95:123;
    const bottom=h-(compact?55:80);
    const spacing=compact?6:9;
    const totalWidth=Math.min(w-18,1000);
    const cardWidth=(totalWidth-spacing*(columns-1))/columns;
    const cardHeight=Math.max(35,Math.min(compact?86:103,(bottom-top-spacing*(rows-1))/Math.max(1,rows)));
    const overallHeight=rows*cardHeight+(rows-1)*spacing;
    const startX=cx-totalWidth/2;
    const startY=top+Math.max(0,(bottom-top-overallHeight)/2);
    this.listBackground.clear();
    this.rows.forEach((row,i)=>{
      const item=visible[i];
      for(const element of Object.values(row))element.setVisible(Boolean(item));
      if(!item)return;
      const col=i%columns,line=Math.floor(i/columns);
      const x=startX+col*(cardWidth+spacing),y=startY+line*(cardHeight+spacing);
      const accent=ACHIEVEMENT_TIERS[item.tier].color;
      this.listBackground.fillStyle(item.unlocked?0x15312b:0x101a2c,0.97)
        .fillRoundedRect(x,y,cardWidth,cardHeight,9);
      this.listBackground.lineStyle(1,item.unlocked?accent:0x334155,0.75)
        .strokeRoundedRect(x,y,cardWidth,cardHeight,9);
      this.listBackground.fillStyle(accent,item.unlocked?1:0.45).fillRect(x+5,y+8,3,Math.max(1,cardHeight-16));
      const center=x+cardWidth/2;
      const small=cardHeight<70;
      const name=item.unlocked?`✓ ${item.title}`:`◇ ${item.title}`;
      row.title.setText(name).setFontSize(small?12:14).setColor(item.unlocked?'#4ade80':'#ffffff')
        .setWordWrapWidth(cardWidth-24).setPosition(center,y+cardHeight*(small?0.21:0.19));
      row.description.setText(item.description).setFontSize(small?9:11)
        .setWordWrapWidth(cardWidth-22).setPosition(center,y+cardHeight*0.47);
      const amount=Math.min(item.value,item.target);
      row.progress.setText(item.unlocked?`${item.tier.toUpperCase()} • +${item.points} POINTS`:
        `${item.tier.toUpperCase()} • ${amount.toLocaleString()} / ${item.target.toLocaleString()}`)
        .setFontSize(small?9:10).setPosition(center,y+cardHeight*(small?0.79:0.76));
      row.date.setText(item.unlocked ? new Date(item.unlockedAt).toLocaleDateString() : 'LOCKED')
        .setPosition(center,y+cardHeight*0.96).setVisible(!small);
      if(!item.unlocked && !small){
        const barWidth=cardWidth-30,barY=y+cardHeight-14;
        this.listBackground.fillStyle(0x334155,1).fillRoundedRect(center-barWidth/2,barY,barWidth,4,2);
        if(item.progress>0) this.listBackground.fillStyle(accent,1)
          .fillRoundedRect(center-barWidth/2,barY,Math.max(1,barWidth*item.progress),4,2);
      }
    });
    const bw=Math.max(78,Math.min(125,(w-38)/3-5));
    const buttonsY=h-(compact?26:43);
    for(const [button,x] of [[this.prev,cx-bw-6],[this.back,cx],[this.next,cx+bw+6]]){
      button.resize(bw,compact?28:37).setPosition(x,buttonsY);
      button.label.setFontSize(w<360?9:11);
    }
    this.pageText.setText(`Page ${this.page+1} / ${pages}`)
      .setPosition(cx,h-9).setVisible(!compact);
  }

  goBack(){this.scene.start('MainMenuScene');}
  cleanup(){
    this.scale.off('resize',this.layout,this);
    this.input.keyboard?.off('keydown-ESC',this.goBack,this);
    this.input.keyboard?.off('keydown-LEFT',this.left,this);
    this.input.keyboard?.off('keydown-RIGHT',this.right,this);
    this.backgroundEffect?.destroy();
  }
  update(_time,delta){this.backgroundEffect?.update(delta);}
}
