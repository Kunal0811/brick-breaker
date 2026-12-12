import Phaser from 'phaser';

export default class Paddle extends Phaser.GameObjects.Rectangle {

    constructor(scene, x, y, width, height) {
        super(scene, x, y, width, height, 0x38bdf8);

        scene.add.existing(this);
        scene.physics.add.existing(this);

        this.body.setAllowGravity(false);
        this.body.setImmovable(true);

        this.speed = 650;
    }

    moveLeft() {
        this.body.setVelocityX(-this.speed);
    }

    moveRight() {
        this.body.setVelocityX(this.speed);
    }

    stop() {
        this.body.setVelocityX(0);
    }

    moveTo(x) {
        this.x = x;
    }

    constrain(left, right) {
        this.x = Phaser.Math.Clamp(
            this.x,
            left + this.width / 2,
            right - this.width / 2
        );
    }
}