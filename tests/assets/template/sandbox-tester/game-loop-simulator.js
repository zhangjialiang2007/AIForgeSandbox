// 游戏循环模拟器 - 使用 Sequential Await 模式
// 模拟一个简单的游戏循环，包含玩家、敌人和游戏逻辑
// 使用 await 模式确保在函数完成时所有进程都能正确终止

console.log('🎮 启动游戏循环模拟器...');

// 游戏状态
let gameState = {
    isRunning: false,
    isPaused: false,
    frameCount: 0,
    startTime: null,
    fps: 2, // 每秒2帧，便于观察
    lastFrameTime: 0,
    shouldStop: false // 用于控制游戏循环的停止
};

// 游戏实体
class GameObject {
    constructor(name, x = 0, y = 0) {
        this.name = name;
        this.x = x;
        this.y = y;
        this.health = 100;
        this.maxHealth = 100;
        this.speed = 1;
        this.isAlive = true;
    }

    update() {
        // 基础更新逻辑
    }

    takeDamage(amount) {
        this.health = Math.max(0, this.health - amount);
        if (this.health <= 0) {
            this.isAlive = false;
        }
    }

    heal(amount) {
        this.health = Math.min(this.maxHealth, this.health + amount);
    }

    getStatus() {
        return `${this.name}: HP(${this.health}/${this.maxHealth}) Pos(${this.x},${this.y}) ${this.isAlive ? '🟢' : '💀'}`;
    }
}

// 玩家类
class Player extends GameObject {
    constructor(name) {
        super(name, 10, 10);
        this.level = 1;
        this.experience = 0;
        this.experienceToNext = 100;
        this.score = 0;
    }

    update() {
        if (!this.isAlive) return;

        // 随机移动
        if (Math.random() < 0.3) {
            this.x += Math.floor(Math.random() * 3) - 1; // -1, 0, 1
            this.y += Math.floor(Math.random() * 3) - 1;

            // 边界检查
            this.x = Math.max(0, Math.min(20, this.x));
            this.y = Math.max(0, Math.min(20, this.y));
        }

        // 自然恢复
        if (Math.random() < 0.1) {
            this.heal(5);
        }
    }

    gainExperience(amount) {
        this.experience += amount;
        this.score += amount;

        if (this.experience >= this.experienceToNext) {
            this.levelUp();
        }
    }

    levelUp() {
        this.level++;
        this.experience = 0;
        this.experienceToNext = Math.floor(this.experienceToNext * 1.5);
        this.maxHealth += 20;
        this.health = this.maxHealth; // 升级时满血

        console.log(`🎉 ${this.name} 升级到 ${this.level} 级！`);
    }

    getStatus() {
        return `${super.getStatus()} Lv.${this.level} EXP(${this.experience}/${this.experienceToNext}) Score:${this.score}`;
    }
}

// 敌人类
class Enemy extends GameObject {
    constructor(name, x, y) {
        super(name, x, y);
        this.health = 50;
        this.maxHealth = 50;
        this.attackPower = 15;
        this.movePattern = Math.random() < 0.5 ? 'patrol' : 'chase';
        this.patrolDirection = Math.floor(Math.random() * 4); // 0:上 1:右 2:下 3:左
    }

    update(player) {
        if (!this.isAlive) return;

        if (this.movePattern === 'chase' && player.isAlive) {
            // 追逐玩家
            if (this.x < player.x) this.x++;
            else if (this.x > player.x) this.x--;

            if (this.y < player.y) this.y++;
            else if (this.y > player.y) this.y--;
        } else {
            // 巡逻模式
            this.patrol();
        }

        // 边界检查
        this.x = Math.max(0, Math.min(20, this.x));
        this.y = Math.max(0, Math.min(20, this.y));
    }

    patrol() {
        const directions = [
            { x: 0, y: -1 }, // 上
            { x: 1, y: 0 },  // 右
            { x: 0, y: 1 },  // 下
            { x: -1, y: 0 }  // 左
        ];

        if (Math.random() < 0.3) {
            const dir = directions[this.patrolDirection];
            this.x += dir.x;
            this.y += dir.y;

            // 随机改变方向
            if (Math.random() < 0.2) {
                this.patrolDirection = Math.floor(Math.random() * 4);
            }
        }
    }

    attack(target) {
        if (!this.isAlive || !target.isAlive) return false;

        const distance = Math.abs(this.x - target.x) + Math.abs(this.y - target.y);
        if (distance <= 1) {
            target.takeDamage(this.attackPower);
            console.log(`⚔️ ${this.name} 攻击了 ${target.name}，造成 ${this.attackPower} 点伤害！`);
            return true;
        }
        return false;
    }
}

// 游戏世界类
class GameWorld {
    constructor() {
        this.player = new Player('勇者');
        this.enemies = [];
        this.spawnTimer = 0;
        this.maxEnemies = 5;
    }

    async start() {
        if (gameState.isRunning) {
            console.log('⚠️ 游戏已在运行中');
            return;
        }

        gameState.isRunning = true;
        gameState.isPaused = false;
        gameState.shouldStop = false;
        gameState.startTime = Date.now();
        gameState.frameCount = 0;

        console.log('🚀 游戏开始！');
        console.log(`🎯 玩家: ${this.player.getStatus()}`);

        // 生成初始敌人
        this.spawnEnemies(2);

        // 启动游戏循环 (使用 await 模式)
        await this.runGameLoop();
    }

    pause() {
        if (!gameState.isRunning) {
            console.log('⚠️ 游戏未运行');
            return;
        }

        gameState.isPaused = !gameState.isPaused;
        const status = gameState.isPaused ? '暂停' : '恢复';
        console.log(`⏸️ 游戏已${status}`);
    }

    stop() {
        if (!gameState.isRunning) {
            console.log('⚠️ 游戏未运行');
            return;
        }

        gameState.isRunning = false;
        gameState.isPaused = false;
        gameState.shouldStop = true;

        console.log('🛑 游戏结束');
        this.showGameSummary();
    }

    // 新的游戏循环实现 - 使用 async/await 而不是 setInterval
    async runGameLoop() {
        const frameInterval = 1000 / gameState.fps;

        while (gameState.isRunning && !gameState.shouldStop) {
            const frameStart = Date.now();

            if (!gameState.isPaused) {
                this.update();
                this.render();
                gameState.frameCount++;
            }

            // 等待到下一帧时间
            const frameTime = Date.now() - frameStart;
            const waitTime = Math.max(0, frameInterval - frameTime);
            await this.sleep(waitTime);
        }

        console.log('🎮 游戏循环已结束');
    }

    // 辅助方法: 异步等待
    sleep(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    update() {
        // 更新玩家
        this.player.update();

        // 更新敌人
        this.enemies.forEach(enemy => {
            enemy.update(this.player);

            // 敌人攻击玩家
            if (enemy.attack(this.player)) {
                // 攻击成功
            }
        });

        // 玩家反击（简单AI）
        if (this.player.isAlive && Math.random() < 0.4) {
            this.playerAttack();
        }

        // 清理死亡的敌人
        const deadEnemies = this.enemies.filter(enemy => !enemy.isAlive);
        deadEnemies.forEach(enemy => {
            this.player.gainExperience(25);
            console.log(`💀 ${enemy.name} 被击败了！获得 25 经验值`);
        });
        this.enemies = this.enemies.filter(enemy => enemy.isAlive);

        // 生成新敌人
        this.spawnTimer++;
        if (this.spawnTimer >= 10 && this.enemies.length < this.maxEnemies) { // 每10帧尝试生成
            this.spawnEnemies(1);
            this.spawnTimer = 0;
        }

        // 检查游戏结束条件
        if (!this.player.isAlive) {
            console.log('💀 玩家死亡！游戏结束');
            this.stop();
        }
    }

    playerAttack() {
        const nearbyEnemies = this.enemies.filter(enemy => {
            const distance = Math.abs(this.player.x - enemy.x) + Math.abs(this.player.y - enemy.y);
            return distance <= 1 && enemy.isAlive;
        });

        if (nearbyEnemies.length > 0) {
            const target = nearbyEnemies[0];
            const damage = 20 + this.player.level * 5;
            target.takeDamage(damage);
            console.log(`⚔️ ${this.player.name} 攻击了 ${target.name}，造成 ${damage} 点伤害！`);
        }
    }

    spawnEnemies(count) {
        for (let i = 0; i < count; i++) {
            const x = Math.floor(Math.random() * 21);
            const y = Math.floor(Math.random() * 21);
            const enemyNames = ['哥布林', '骷髅兵', '野狼', '蜘蛛', '史莱姆'];
            const name = enemyNames[Math.floor(Math.random() * enemyNames.length)];

            const enemy = new Enemy(name, x, y);
            this.enemies.push(enemy);
            console.log(`👹 新敌人出现: ${enemy.getStatus()}`);
        }
    }

    render() {
        // 每5帧显示一次状态
        if (gameState.frameCount % 5 === 0) {
            const runTime = Math.round((Date.now() - gameState.startTime) / 1000);
            const status = gameState.isPaused ? '[暂停]' : '[运行]';

            console.log(`\n${status} [${runTime}s] 帧:${gameState.frameCount}`);
            console.log(`🎯 ${this.player.getStatus()}`);
            console.log(`👹 敌人数量: ${this.enemies.length}`);

            if (this.enemies.length > 0) {
                console.log(`   最近敌人: ${this.enemies[0].getStatus()}`);
            }
        }
    }

    showGameSummary() {
        const duration = (Date.now() - gameState.startTime) / 1000;

        console.log('\n🎮 游戏摘要:');
        console.log(`   游戏时长: ${duration.toFixed(1)}秒`);
        console.log(`   总帧数: ${gameState.frameCount}`);
        console.log(`   平均FPS: ${(gameState.frameCount / duration).toFixed(1)}`);
        console.log(`   最终等级: ${this.player.level}`);
        console.log(`   最终分数: ${this.player.score}`);
        console.log(`   剩余血量: ${this.player.health}/${this.player.maxHealth}`);
        console.log(`   剩余敌人: ${this.enemies.length}`);
    }

    getStatus() {
        return {
            isRunning: gameState.isRunning,
            isPaused: gameState.isPaused,
            frameCount: gameState.frameCount,
            player: {
                level: this.player.level,
                health: this.player.health,
                score: this.player.score,
                isAlive: this.player.isAlive
            },
            enemies: this.enemies.length,
            startTime: gameState.startTime
        };
    }
}

// 创建游戏世界实例
const gameWorld = new GameWorld();

// 演示控制命令
console.log('\n📋 可用控制命令:');
console.log('  await gameWorld.start()  - 开始游戏 (异步)');
console.log('  gameWorld.pause()        - 暂停/恢复游戏');
console.log('  gameWorld.stop()         - 停止游戏');
console.log('  gameWorld.getStatus()    - 获取游戏状态');

// 主要演示函数 - 使用 Sequential Await 模式
async function runGameDemo() {
    console.log('\n🎬 开始游戏演示...');

    // 任务1: 启动游戏并运行一段时间
    console.log('\n📋 任务1: 启动游戏');
    const gamePromise = gameWorld.start();

    // 任务2: 等待3秒后暂停游戏
    console.log('\n📋 任务2: 等待3秒后暂停游戏');
    await new Promise(resolve => setTimeout(resolve, 3000));
    gameWorld.pause();

    // 任务3: 等待2秒后恢复游戏
    console.log('\n📋 任务3: 等待2秒后恢复游戏');
    await new Promise(resolve => setTimeout(resolve, 2000));
    gameWorld.pause();

    // 任务4: 等待5秒后停止游戏
    console.log('\n📋 任务4: 等待5秒后停止游戏');
    await new Promise(resolve => setTimeout(resolve, 5000));
    gameWorld.stop();

    // 等待游戏循环完全结束
    await gamePromise;

    console.log('\n✅ 游戏演示完成，所有进程已正确终止');
}

// 注意: 这个脚本使用 Sequential Await 模式
console.log('\n⚠️ 注意: 此脚本使用 Sequential Await 模式');
console.log('   当函数完成时，所有相关进程将自动终止');

// 导出控制接口
if (typeof window !== 'undefined') {
    window.gameWorld = gameWorld;
    window.gameState = gameState;
    window.runGameDemo = runGameDemo;
}

// 启动演示
console.log('\n🚀 启动游戏演示...');
await runGameDemo().catch(error => {
    console.error('❌ 游戏演示出错:', error);
});

