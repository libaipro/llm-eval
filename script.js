/* ============================================
   全球大模型评测 - 交互脚本
   ============================================ */

// ---- 粒子背景 ----
(function initParticles() {
    const canvas = document.createElement('canvas');
    canvas.id = 'particles-canvas';
    document.body.prepend(canvas);
    const ctx = canvas.getContext('2d');
    let w, h, particles = [], mouse = { x: null, y: null };

    function resize() {
        w = canvas.width = window.innerWidth;
        h = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    document.addEventListener('mousemove', e => {
        mouse.x = e.clientX;
        mouse.y = e.clientY;
    });

    class Particle {
        constructor() { this.reset(); }
        reset() {
            this.x = Math.random() * w;
            this.y = Math.random() * h;
            this.size = Math.random() * 2 + 0.5;
            this.speedX = (Math.random() - 0.5) * 0.5;
            this.speedY = (Math.random() - 0.5) * 0.5;
            this.opacity = Math.random() * 0.5 + 0.1;
            this.color = ['#06b6d4', '#3b82f6', '#8b5cf6', '#10b981'][Math.floor(Math.random() * 4)];
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.x < 0 || this.x > w) this.speedX *= -1;
            if (this.y < 0 || this.y > h) this.speedY *= -1;
            // Mouse interaction
            if (mouse.x !== null) {
                const dx = mouse.x - this.x, dy = mouse.y - this.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 120) {
                    this.x -= dx * 0.01;
                    this.y -= dy * 0.01;
                }
            }
        }
        draw() {
            ctx.beginPath();
            ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            ctx.fillStyle = this.color;
            ctx.globalAlpha = this.opacity;
            ctx.fill();
            ctx.globalAlpha = 1;
        }
    }

    const count = Math.min(80, Math.floor(w * h / 15000));
    for (let i = 0; i < count; i++) particles.push(new Particle());

    function connectParticles() {
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 150) {
                    ctx.beginPath();
                    ctx.strokeStyle = '#06b6d4';
                    ctx.globalAlpha = 0.06 * (1 - dist / 150);
                    ctx.lineWidth = 0.5;
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.stroke();
                    ctx.globalAlpha = 1;
                }
            }
        }
    }

    function animate() {
        ctx.clearRect(0, 0, w, h);
        particles.forEach(p => { p.update(); p.draw(); });
        connectParticles();
        requestAnimationFrame(animate);
    }
    animate();
})();

// ---- 导航栏滚动效果 ----
(function initNav() {
    const navbar = document.querySelector('.navbar');
    const links = document.querySelectorAll('.nav-links a');
    const sections = document.querySelectorAll('section[id]');

    window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.scrollY > 50);

        // Active section highlight
        let current = '';
        sections.forEach(s => {
            if (window.scrollY >= s.offsetTop - 200) current = s.id;
        });
        links.forEach(a => {
            a.classList.toggle('active', a.getAttribute('href') === '#' + current);
        });
    });
})();

// ---- 进度条动画修复 ----
(function fixBars() {
    document.querySelectorAll('.mini-bar-fill').forEach(bar => {
        const width = bar.style.width;
        bar.style.setProperty('--target-width', width);
        bar.style.width = '0';
        // Trigger re-animation on scroll
    });

    const observer = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                e.target.querySelectorAll('.mini-bar-fill').forEach(bar => {
                    const target = bar.style.getPropertyValue('--target-width');
                    bar.style.animation = 'none';
                    bar.offsetHeight; // reflow
                    bar.style.animation = '';
                    bar.style.width = target;
                });
            }
        });
    }, { threshold: 0.2 });

    document.querySelectorAll('.model-card').forEach(card => observer.observe(card));
})();

// ---- 滚动显示动画 ----
(function initReveal() {
    const reveals = document.querySelectorAll('.section-title, .section-desc, .comparison-table, .recommend-card, .summary-card');
    reveals.forEach(el => el.classList.add('reveal'));

    const observer = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                e.target.classList.add('visible');
            }
        });
    }, { threshold: 0.1 });

    reveals.forEach(el => observer.observe(el));
})();

// ---- 雷达图 ----
(function initRadar() {
    const canvas = document.getElementById('radarCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const size = 500;
    const center = size / 2;
    const radius = 180;

    const dimensions = ['代码能力', '推理能力', '多模态', '中文能力', '性价比', '生态/社区'];

    const modelData = {
        claude:   { values: [96, 92, 82, 88, 60, 78], color: '#f59e0b', label: 'Claude' },
        gpt:      { values: [90, 91, 95, 87, 50, 97], color: '#10b981', label: 'GPT-4o/o3' },
        gemini:   { values: [85, 86, 93, 80, 70, 82], color: '#3b82f6', label: 'Gemini' },
        deepseek: { values: [87, 90, 65, 96, 98, 75], color: '#8b5cf6', label: 'DeepSeek' },
        llama:    { values: [82, 78, 68, 78, 95, 95], color: '#ef4444', label: 'Llama 4' }
    };

    let currentModel = 'claude';
    let animationProgress = 0;
    let animationId = null;

    function drawBackground() {
        ctx.clearRect(0, 0, size, size);
        const levels = 5;
        for (let l = levels; l >= 1; l--) {
            const r = (radius / levels) * l;
            ctx.beginPath();
            for (let i = 0; i <= dimensions.length; i++) {
                const angle = (Math.PI * 2 / dimensions.length) * i - Math.PI / 2;
                const x = center + r * Math.cos(angle);
                const y = center + r * Math.sin(angle);
                i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
            }
            ctx.closePath();
            ctx.strokeStyle = 'rgba(6, 182, 212, 0.1)';
            ctx.lineWidth = 1;
            ctx.stroke();
            if (l === levels) {
                ctx.fillStyle = 'rgba(6, 182, 212, 0.02)';
                ctx.fill();
            }
        }

        // Axes
        dimensions.forEach((dim, i) => {
            const angle = (Math.PI * 2 / dimensions.length) * i - Math.PI / 2;
            const x = center + radius * Math.cos(angle);
            const y = center + radius * Math.sin(angle);
            ctx.beginPath();
            ctx.moveTo(center, center);
            ctx.lineTo(x, y);
            ctx.strokeStyle = 'rgba(6, 182, 212, 0.08)';
            ctx.stroke();

            // Labels
            const labelR = radius + 28;
            const lx = center + labelR * Math.cos(angle);
            const ly = center + labelR * Math.sin(angle);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '13px "Noto Sans SC", sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(dim, lx, ly);
        });
    }

    function drawModel(key, progress, alpha) {
        const data = modelData[key];
        if (!data) return;
        const vals = data.values;

        ctx.beginPath();
        vals.forEach((v, i) => {
            const r = (v / 100) * radius * progress;
            const angle = (Math.PI * 2 / dimensions.length) * i - Math.PI / 2;
            const x = center + r * Math.cos(angle);
            const y = center + r * Math.sin(angle);
            i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
        });
        ctx.closePath();

        ctx.fillStyle = data.color + Math.round(alpha * 0.25 * 255).toString(16).padStart(2, '0');
        ctx.fill();
        ctx.strokeStyle = data.color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Dots
        vals.forEach((v, i) => {
            const r = (v / 100) * radius * progress;
            const angle = (Math.PI * 2 / dimensions.length) * i - Math.PI / 2;
            const x = center + r * Math.cos(angle);
            const y = center + r * Math.sin(angle);
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fillStyle = data.color;
            ctx.globalAlpha = alpha;
            ctx.fill();
            ctx.globalAlpha = 1;
            // Glow
            ctx.beginPath();
            ctx.arc(x, y, 8, 0, Math.PI * 2);
            ctx.fillStyle = data.color + '30';
            ctx.fill();
        });

        // Score labels on dots
        if (progress > 0.9) {
            vals.forEach((v, i) => {
                const r = (v / 100) * radius * progress;
                const angle = (Math.PI * 2 / dimensions.length) * i - Math.PI / 2;
                const x = center + r * Math.cos(angle);
                const y = center + r * Math.sin(angle);
                ctx.fillStyle = data.color;
                ctx.globalAlpha = alpha * Math.min(1, (progress - 0.9) * 10);
                ctx.font = 'bold 11px Orbitron, sans-serif';
                ctx.textAlign = 'center';
                ctx.fillText(v, x, y - 14);
                ctx.globalAlpha = 1;
            });
        }
    }

    function drawLegend(keys) {
        const startY = 20;
        keys.forEach((key, i) => {
            const data = modelData[key];
            if (!data) return;
            ctx.fillStyle = data.color;
            ctx.fillRect(16, startY + i * 22, 12, 12);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '12px "Noto Sans SC", sans-serif';
            ctx.textAlign = 'left';
            ctx.fillText(data.label, 34, startY + i * 22 + 10);
        });
    }

    function render() {
        drawBackground();
        if (currentModel === 'all') {
            Object.keys(modelData).forEach(key => drawModel(key, animationProgress, 0.6));
            drawLegend(Object.keys(modelData));
        } else {
            drawModel(currentModel, animationProgress, 1);
            drawLegend([currentModel]);
        }
    }

    function animateTo(model) {
        currentModel = model;
        animationProgress = 0;
        if (animationId) cancelAnimationFrame(animationId);

        function step() {
            animationProgress += 0.03;
            if (animationProgress > 1) animationProgress = 1;
            render();
            if (animationProgress < 1) {
                animationId = requestAnimationFrame(step);
            }
        }
        step();
    }

    // Controls
    document.querySelectorAll('.radar-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.radar-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            animateTo(btn.dataset.target);
        });
    });

    // Initial draw
    animateTo('claude');

    // Responsive canvas
    function resizeCanvas() {
        const container = canvas.parentElement;
        const w = Math.min(500, container.clientWidth - 20);
        canvas.style.width = w + 'px';
        canvas.style.height = w + 'px';
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
})();

// ---- 数字滚动动画 ----
(function initCountUp() {
    const observer = new IntersectionObserver(entries => {
        entries.forEach(e => {
            if (e.isIntersecting) {
                const nums = e.target.querySelectorAll('.stat-number');
                nums.forEach(el => {
                    const target = parseInt(el.textContent);
                    if (isNaN(target)) return;
                    let current = 0;
                    const step = Math.ceil(target / 60);
                    const interval = setInterval(() => {
                        current += step;
                        if (current >= target) {
                            current = target;
                            clearInterval(interval);
                        }
                        el.textContent = current;
                    }, 16);
                });
                observer.unobserve(e.target);
            }
        });
    }, { threshold: 0.5 });

    const stats = document.querySelector('.hero-stats');
    if (stats) observer.observe(stats);
})();

// ---- 卡片鼠标光效 ----
(function initCardGlow() {
    document.querySelectorAll('.model-card, .recommend-card').forEach(card => {
        card.addEventListener('mousemove', e => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            card.style.setProperty('--mouse-x', x + 'px');
            card.style.setProperty('--mouse-y', y + 'px');
            card.style.background = `radial-gradient(circle 200px at ${x}px ${y}px, rgba(6,182,212,0.06), transparent), var(--bg-card)`;
        });
        card.addEventListener('mouseleave', () => {
            card.style.background = 'var(--bg-card)';
        });
    });
})();

// ---- 平滑滚动 ----
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', e => {
        e.preventDefault();
        const target = document.querySelector(anchor.getAttribute('href'));
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
});
