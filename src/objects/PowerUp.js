
import Phaser from 'phaser';
import { GAME_CONSTANTS } from '../config/gameConstants.js';

export default class PowerUp extends Phaser.GameObjects.Rectangle {

    constructor(scene, x, y, type) {
        const settings = GAME_CONSTANTS.POWER_UPS;
        const config = settings.TYPES[type];

        super(
            scene,
            x,
            y,
            settings.WIDTH,
            settings.HEIGHT,
            config.color
        );

        this.type = type;
        this.config = config;

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setAllowGravity(false);

        this.body.setVelocityY(
            settings.FALL_SPEED
        );

        this.setDepth(5);
        this.setStrokeStyle(1, 0xffffff, 0.5);

        this.symbolText = scene.add.text(
            x,
            y,
            config.symbol,
            {
                fontFamily: 'Arial',
                fontSize: '14px',
                fontStyle: 'bold',
                color: '#ffffff'
            }
        ).setOrigin(0.5).setDepth(6);

        this.on('destroy', () => {
            if (this.symbolText?.scene) {
                this.symbolText.destroy();
            }
        });
    }

    update() {
        if (!this.active) return;

        this.symbolText.setPosition(
            this.x,
            this.y
        );
    }

    collect() {
        if (!this.active) return;

        this.body.enable = false;

        this.destroy();
    }
}