// 隐藏设置系统模块
const SettingsManager = {
    // 秘密序列：++ -- ====
    SECRET_SEQUENCE: ['+', '+', '-', '-', '=', '=', '=', '='],
    currentSequence: [],

    // 设置数据
    settings: {
        timeMode: 'auto',        // 'auto' | 'manual' | 'future'
        manualTime: null,        // 手动输入的时间
        futureMinutes: 5,        // N分钟后
        blindPeople: 3,          // 盲选人数
        clicksPerPerson: 3,      // 每人点击次数
        soundEnabled: true       // 音效开关
    },

    // 历史记录
    history: [],

    init() {
        this.loadSettings();
        this.loadHistory();
        this.bindEvents();
    },

    /**
     * 检查秘密序列
     * @param {string} key - 按下的键
     */
    checkSecretSequence(key) {
        this.currentSequence.push(key);

        // 只保留最后8个按键
        if (this.currentSequence.length > this.SECRET_SEQUENCE.length) {
            this.currentSequence.shift();
        }

        // 检查是否匹配秘密序列
        if (this.arraysEqual(this.currentSequence, this.SECRET_SEQUENCE)) {
            this.openSettings();
            this.currentSequence = [];
        }
    },

    /**
     * 比较两个数组是否相等
     */
    arraysEqual(arr1, arr2) {
        if (arr1.length !== arr2.length) return false;
        for (let i = 0; i < arr1.length; i++) {
            if (arr1[i] !== arr2[i]) return false;
        }
        return true;
    },

    /**
     * 打开设置面板
     */
    openSettings() {
        const panel = document.getElementById('settingsPanel');
        panel.classList.add('active');

        // 恢复当前设置
        document.querySelector(`input[name="timeMode"][value="${this.settings.timeMode}"]`).checked = true;
        document.getElementById('manualTime').value = this.settings.manualTime || '';
        document.getElementById('futureMinutes').value = this.settings.futureMinutes;
        document.getElementById('blindPeople').value = this.settings.blindPeople;
        document.getElementById('clicksPerPerson').value = this.settings.clicksPerPerson;
        document.getElementById('soundEnabled').checked = this.settings.soundEnabled;

        AudioManager.playClick();
    },

    /**
     * 关闭设置面板
     */
    closeSettings() {
        const panel = document.getElementById('settingsPanel');
        panel.classList.remove('active');
    },

    /**
     * 确认设置
     */
    confirmSettings() {
        // 读取设置
        const timeMode = document.querySelector('input[name="timeMode"]:checked').value;
        this.settings.timeMode = timeMode;

        if (timeMode === 'manual') {
            const manualTime = document.getElementById('manualTime').value;
            if (manualTime && /^\d{8}$/.test(manualTime)) {
                this.settings.manualTime = manualTime;  // 保持字符串格式
            } else {
                alert('请输入正确的时间格式（MMDDHHmm）');
                return;
            }
        } else if (timeMode === 'future') {
            this.settings.futureMinutes = parseInt(document.getElementById('futureMinutes').value);
        }

        this.settings.blindPeople = parseInt(document.getElementById('blindPeople').value);
        this.settings.clicksPerPerson = parseInt(document.getElementById('clicksPerPerson').value);
        this.settings.soundEnabled = document.getElementById('soundEnabled').checked;

        // 更新音效设置
        AudioManager.setEnabled(this.settings.soundEnabled);

        // 保存设置
        this.saveSettings();

        // 关闭面板
        this.closeSettings();

        // 自动触发魔术模式
        Calculator.startMagicMode();

        AudioManager.playClick();
    },

    /**
     * 获取目标时间
     */
    getTargetTime() {
        switch (this.settings.timeMode) {
            case 'auto':
                return MagicAlgorithm.getCurrentTimeNumber();
            case 'manual':
                return this.settings.manualTime;
            case 'future':
                return MagicAlgorithm.getFutureTimeNumber(this.settings.futureMinutes);
            default:
                return MagicAlgorithm.getCurrentTimeNumber();
        }
    },

    /**
     * 打开历史记录
     */
    openHistory() {
        const panel = document.getElementById('historyPanel');
        const list = document.getElementById('historyList');

        // 清空列表
        list.innerHTML = '';

        // 显示历史记录
        if (this.history.length === 0) {
            list.innerHTML = '<p style="text-align: center; color: #999;">暂无历史记录</p>';
        } else {
            this.history.forEach((record, index) => {
                const item = document.createElement('div');
                item.className = 'history-item';

                const time = document.createElement('div');
                time.className = 'history-item-time';
                time.textContent = `${record.date} - 目标: ${MagicAlgorithm.formatTimeNumber(record.target)}`;

                const numbers = document.createElement('div');
                numbers.className = 'history-item-numbers';
                numbers.textContent = `数字: ${record.numbers.join(' + ')} = ${record.sum}`;

                item.appendChild(time);
                item.appendChild(numbers);
                list.appendChild(item);
            });
        }

        panel.classList.add('active');
        AudioManager.playClick();
    },

    /**
     * 关闭历史记录
     */
    closeHistory() {
        const panel = document.getElementById('historyPanel');
        panel.classList.remove('active');
    },

    /**
     * 清空历史记录
     */
    clearHistory() {
        if (confirm('确定要清空所有历史记录吗？')) {
            this.history = [];
            this.saveHistory();
            this.openHistory(); // 刷新显示
            AudioManager.playClick();
        }
    },

    /**
     * 添加历史记录
     */
    addHistory(numbers, target) {
        const sum = numbers.reduce((acc, num) => acc + num, 0);
        const now = new Date();
        const dateStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')} ${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

        this.history.unshift({
            date: dateStr,
            numbers: numbers,
            target: target,
            sum: sum
        });

        // 只保留最近20条记录
        if (this.history.length > 20) {
            this.history = this.history.slice(0, 20);
        }

        this.saveHistory();
    },

    /**
     * 保存设置到localStorage
     */
    saveSettings() {
        try {
            localStorage.setItem('calculatorMagicSettings', JSON.stringify(this.settings));
        } catch (e) {
            console.error('保存设置失败', e);
        }
    },

    /**
     * 从localStorage加载设置
     */
    loadSettings() {
        try {
            const saved = localStorage.getItem('calculatorMagicSettings');
            if (saved) {
                this.settings = { ...this.settings, ...JSON.parse(saved) };
                AudioManager.setEnabled(this.settings.soundEnabled);
            }
        } catch (e) {
            console.error('加载设置失败', e);
        }
    },

    /**
     * 保存历史记录
     */
    saveHistory() {
        try {
            localStorage.setItem('calculatorMagicHistory', JSON.stringify(this.history));
        } catch (e) {
            console.error('保存历史失败', e);
        }
    },

    /**
     * 加载历史记录
     */
    loadHistory() {
        try {
            const saved = localStorage.getItem('calculatorMagicHistory');
            if (saved) {
                this.history = JSON.parse(saved);
            }
        } catch (e) {
            console.error('加载历史失败', e);
        }
    },

    /**
     * 绑定事件
     */
    bindEvents() {
        // 确认设置按钮
        document.getElementById('btnConfirmSettings').addEventListener('click', () => {
            this.confirmSettings();
        });

        // 历史记录按钮
        document.getElementById('btnHistory').addEventListener('click', () => {
            this.closeSettings();
            this.openHistory();
        });

        // 关闭历史记录
        document.getElementById('btnCloseHistory').addEventListener('click', () => {
            this.closeHistory();
        });

        // 清空历史
        document.getElementById('btnClearHistory').addEventListener('click', () => {
            this.clearHistory();
        });
    }
};
