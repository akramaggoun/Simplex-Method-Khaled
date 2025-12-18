/**
 * Background Animation - Floating Matrices
 * Renders floating mathematical matrices and symbols.
 */

const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');

let width, height;
let floatingElements = [];
const elementCount = 20; // Number of floating items

// Resize handling
function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width;
    canvas.height = height;
}

window.addEventListener('resize', resize);
resize();

class FloatingMatrix {
    constructor() {
        this.reset();
    }

    reset() {
        this.x = Math.random() * width;
        this.y = Math.random() * height + height; // Start below or random
        this.vy = (Math.random() * 0.5 + 0.2) * -1; // Float Up
        this.opacity = 0;
        this.fadeState = 'in'; // in, hold, out
        this.holdTime = Math.random() * 200 + 100;

        // Generate random matrix content 2x2 or 3x3
        this.rows = Math.floor(Math.random() * 2) + 2; // 2 or 3
        this.cols = this.rows;
        this.data = [];
        for (let r = 0; r < this.rows; r++) {
            let row = [];
            for (let c = 0; c < this.cols; c++) {
                row.push(Math.floor(Math.random() * 10)); // 0-9
            }
            this.data.push(row);
        }

        this.fontSize = Math.floor(Math.random() * 10) + 14;
    }

    update() {
        this.y += this.vy;

        // Fade logic
        if (this.fadeState === 'in') {
            this.opacity += 0.01;
            if (this.opacity >= 0.5) {
                this.opacity = 0.5;
                this.fadeState = 'hold';
            }
        } else if (this.fadeState === 'hold') {
            this.holdTime--;
            if (this.holdTime <= 0) this.fadeState = 'out';
        } else if (this.fadeState === 'out') {
            this.opacity -= 0.01;
            if (this.opacity <= 0) {
                this.reset();
                this.y = height + 50; // Reset to bottom
            }
        }

        if (this.y < -100) {
            this.reset();
            this.y = height + 50;
        }
    }

    draw() {
        ctx.fillStyle = `rgba(139, 92, 246, ${this.opacity})`;
        ctx.font = `bold ${this.fontSize}px 'Courier New', monospace`;
        ctx.textAlign = 'center';

        const cellSpacing = this.fontSize * 1.5;
        const totalW = (this.cols - 1) * cellSpacing;
        const totalH = (this.rows - 1) * cellSpacing;

        // Draw brackets
        const bracketPad = 10;
        const h = totalH + this.fontSize;
        const w = totalW + this.fontSize * 1.5;
        const cx = this.x;
        const cy = this.y - totalH / 2;

        // Left bracket [
        ctx.beginPath();
        ctx.moveTo(cx - w / 2 + 5, cy - h / 2);
        ctx.lineTo(cx - w / 2, cy - h / 2);
        ctx.lineTo(cx - w / 2, cy + h / 2);
        ctx.lineTo(cx - w / 2 + 5, cy + h / 2);
        ctx.strokeStyle = `rgba(139, 92, 246, ${this.opacity})`;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Right bracket ]
        ctx.beginPath();
        ctx.moveTo(cx + w / 2 - 5, cy - h / 2);
        ctx.lineTo(cx + w / 2, cy - h / 2);
        ctx.lineTo(cx + w / 2, cy + h / 2);
        ctx.lineTo(cx + w / 2 - 5, cy + h / 2);
        ctx.stroke();

        // Draw numbers
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const num = this.data[r][c];
                const nx = this.x - totalW / 2 + c * cellSpacing;
                const ny = this.y - totalH / 2 + r * cellSpacing + this.fontSize / 3;
                ctx.fillText(num, nx, ny);
            }
        }
    }
}

// Initialize
for (let i = 0; i < elementCount; i++) {
    const m = new FloatingMatrix();
    m.y = Math.random() * height; // Distribute initially
    floatingElements.push(m);
}

function animate() {
    ctx.clearRect(0, 0, width, height);

    floatingElements.forEach(el => {
        el.update();
        el.draw();
    });

    requestAnimationFrame(animate);
}

animate();
