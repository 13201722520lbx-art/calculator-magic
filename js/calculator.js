// 计算器核心逻辑 - 修复版本
const Calculator = {
    state: {
        // 计算器基础状态
        currentInput: '',
        previousValue: null,
        operator: null,
        waitingForOperand: false,

        // 魔术模式状态
        magicMode: false,
        magicTarget: null,
        magicNumber: '',
        magicParts: [],
        magicCurrentPerson: 0,
        magicCurrentClick: 0,
        magicPeopleCount: 3,
        magicClicksPerPerson: 3,
        magicInputs: [],  // 记录魔术模式下的所有输入
        magicBuiltNumber: '',  // 当前已构建的魔术数字
        magicStage: 0  // 0=未开始, 1=输入第1个数, 2=输入第2个数, 3=盲选中
    },

    init() {
        this.bindEvents();
        SettingsManager.init();
        this.updateDisplay();
    },

    /**
     * 绑定事件
     */
    bindEvents() {
        // 数字按钮
        document.querySelectorAll('.btn-number').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const value = e.target.dataset.value;
                this.handleNumberInput(value);
            });
        });

        // 运算符按钮
        document.querySelectorAll('.btn-operator').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const value = e.target.dataset.value;
                this.handleOperator(value);
            });
        });

        // 清除按钮
        document.querySelector('.btn-clear').addEventListener('click', () => {
            this.handleClear();
        });

        // 重置按钮
        document.getElementById('btnReset').addEventListener('click', () => {
            this.handleReset();
        });
    },

    /**
     * 处理数字输入
     */
    handleNumberInput(digit) {
        AudioManager.playClick();

        // 魔术模式下的盲选点击
        if (this.state.magicMode && this.state.magicStage === 3) {
            this.handleBlindClick();
            return;
        }

        // 正常模式
        if (this.state.waitingForOperand) {
            this.state.currentInput = digit;
            this.state.waitingForOperand = false;
        } else {
            this.state.currentInput = this.state.currentInput === '0' ? digit : this.state.currentInput + digit;
        }

        this.updateDisplay();
    },

    /**
     * 处理运算符输入
     */
    handleOperator(op) {
        AudioManager.playClick();

        // 检查秘密序列
        SettingsManager.checkSecretSequence(op);

        // 等号特殊处理
        if (op === '=') {
            this.handleEquals();
            return;
        }

        // 魔术模式检查
        if (this.state.magicMode) {
            // 盲选阶段中，点击运算符也算作盲选点击
            if (this.state.magicStage === 3 && this.state.magicCurrentPerson < this.state.magicPeopleCount) {
                console.log('盲选阶段中，运算符点击算作盲选');
                this.handleBlindClick();
                return;
            }

            // 盲选完成后，检查运算符
            if (op !== '+') {
                // 按了除+之外的运算符，退出魔术模式
                this.exitMagicMode();
            } else {
                // 魔术模式下按+
                this.handleMagicPlus();
                return;
            }
        }

        // 正常计算器逻辑
        const inputValue = parseFloat(this.state.currentInput);

        if (this.state.currentInput && !isNaN(inputValue)) {
            if (this.state.operator && this.state.previousValue !== null && !this.state.waitingForOperand) {
                // 执行之前的运算
                const result = this.calculate(this.state.previousValue, inputValue, this.state.operator);
                this.state.currentInput = String(result);
                this.state.previousValue = result;
            } else {
                this.state.previousValue = inputValue;
            }
        }

        this.state.waitingForOperand = true;
        this.state.operator = op;
        this.updateDisplay();
    },

    /**
     * 处理等号
     */
    handleEquals() {
        // 魔术模式检查
        if (this.state.magicMode) {
            // 盲选阶段中，点击等号也算作盲选点击
            if (this.state.magicStage === 3 && this.state.magicCurrentPerson < this.state.magicPeopleCount) {
                console.log('盲选阶段中，等号点击算作盲选');
                this.handleBlindClick();
                return;
            }

            // 检查是否完成所有盲选
            if (this.state.magicStage === 3 && this.state.magicCurrentPerson >= this.state.magicPeopleCount) {
                // 完成魔术，直接计算结果
                const magicNum = parseFloat(this.state.currentInput);
                const result = this.state.previousValue + magicNum;

                this.state.currentInput = String(result);
                this.state.previousValue = null;
                this.state.operator = null;
                this.state.waitingForOperand = true;

                console.log('魔术完成:', {
                    num1: this.state.magicInputs[0],
                    num2: this.state.magicInputs[1],
                    magicNum,
                    result,
                    target: this.state.magicTarget,
                    match: Math.abs(result - this.state.magicTarget) < 0.01
                });

                // 添加到历史记录
                SettingsManager.addHistory([...this.state.magicInputs, magicNum], this.state.magicTarget);

                // 退出魔术模式
                this.exitMagicMode();

                this.updateDisplay();
                AudioManager.playSuccess();
                return;
            }
        }

        // 正常计算器逻辑
        const inputValue = parseFloat(this.state.currentInput);

        if (this.state.operator && this.state.previousValue !== null && !isNaN(inputValue)) {
            const result = this.calculate(this.state.previousValue, inputValue, this.state.operator);
            this.state.currentInput = String(result);
            this.state.previousValue = null;
            this.state.operator = null;
            this.state.waitingForOperand = true;
            this.updateDisplay();
        }
    },

    /**
     * 执行计算
     */
    calculate(a, b, operator) {
        switch (operator) {
            case '+':
                return a + b;
            case '-':
                return a - b;
            case '×':
                return a * b;
            case '÷':
                return b !== 0 ? a / b : 0;
            default:
                return b;
        }
    },

    /**
     * 处理清除
     */
    handleClear() {
        AudioManager.playClick();

        // 盲选阶段中，点击清除也算作盲选点击
        if (this.state.magicMode && this.state.magicStage === 3 && this.state.magicCurrentPerson < this.state.magicPeopleCount) {
            console.log('盲选阶段中，清除点击算作盲选');
            this.handleBlindClick();
            return;
        }

        this.state.currentInput = '0';
        this.state.previousValue = null;
        this.state.operator = null;
        this.state.waitingForOperand = false;
        this.updateDisplay();
    },

    /**
     * 处理重置
     */
    handleReset() {
        if (confirm('确定要重新开始吗？')) {
            this.state = {
                currentInput: '',
                previousValue: null,
                operator: null,
                waitingForOperand: false,
                magicMode: false,
                magicTarget: null,
                magicNumber: '',
                magicParts: [],
                magicCurrentPerson: 0,
                magicCurrentClick: 0,
                magicPeopleCount: 3,
                magicClicksPerPerson: 3,
                magicInputs: [],
                magicBuiltNumber: '',
                magicStage: 0
            };
            this.updateDisplay();
            AudioManager.playClick();
        }
    },

    /**
     * 启动魔术模式
     */
    startMagicMode() {
        // 获取目标时间（字符串格式，保持前导0）
        const targetString = SettingsManager.getTargetTime();
        const target = parseFloat(targetString);

        // 更新状态
        this.state.magicMode = true;
        this.state.magicTarget = target;
        this.state.magicNumber = '';
        this.state.magicParts = [];
        this.state.magicCurrentPerson = 0;
        this.state.magicCurrentClick = 0;
        this.state.magicPeopleCount = SettingsManager.settings.blindPeople;
        this.state.magicClicksPerPerson = SettingsManager.settings.clicksPerPerson;
        this.state.magicInputs = [];
        this.state.magicBuiltNumber = '';
        this.state.magicStage = 0;

        console.log('魔术模式启动，目标时间:', targetString, '=', target);
    },

    /**
     * 处理盲选点击
     */
    handleBlindClick() {
        this.state.magicCurrentClick++;

        // 检查是否到达该人的点击次数
        if (this.state.magicCurrentClick >= this.state.magicClicksPerPerson) {
            // 显示该人负责的数字部分
            const part = this.state.magicParts[this.state.magicCurrentPerson];
            this.state.magicBuiltNumber += part;

            // 更新显示
            this.state.currentInput = this.state.magicBuiltNumber;
            this.updateDisplay();

            // 重置点击计数，进入下一个人
            this.state.magicCurrentClick = 0;
            this.state.magicCurrentPerson++;

            AudioManager.playClick();
        }
        // 否则不显示任何变化（假装点击）
    },

    /**
     * 魔术模式下处理+号
     */
    handleMagicPlus() {
        if (this.state.magicStage === 0) {
            // 第一次按+：记录第一个数字
            if (this.state.currentInput) {
                const num1 = parseFloat(this.state.currentInput);
                this.state.magicInputs.push(num1);
                this.state.previousValue = num1;
                this.state.operator = '+';
                this.state.currentInput = '';
                this.state.waitingForOperand = true;
                this.state.magicStage = 1;

                console.log('第1个数字:', num1);
            }
        } else if (this.state.magicStage === 1) {
            // 第二次按+：记录第二个数字，开始计算魔术数字
            if (this.state.currentInput) {
                const num2 = parseFloat(this.state.currentInput);
                this.state.magicInputs.push(num2);

                // 计算魔术数字
                const sum = this.state.magicInputs[0] + num2;
                const magicNumber = this.state.magicTarget - sum;

                // 分配数字给每个人
                this.state.magicParts = MagicAlgorithm.splitNumberByPeople(
                    magicNumber,
                    this.state.magicPeopleCount
                );

                this.state.magicNumber = String(magicNumber);
                this.state.magicBuiltNumber = '';
                this.state.magicCurrentPerson = 0;
                this.state.magicCurrentClick = 0;
                this.state.magicStage = 3;

                // 更新previousValue
                this.state.previousValue = sum;
                this.state.operator = '+';
                this.state.currentInput = '';
                this.state.waitingForOperand = false;

                console.log('第2个数字:', num2);
                console.log('开始盲选阶段:', {
                    num1: this.state.magicInputs[0],
                    num2,
                    sum,
                    target: this.state.magicTarget,
                    magicNumber,
                    parts: this.state.magicParts
                });
            }
        } else if (this.state.magicStage === 3) {
            // 盲选完成后按+
            if (this.state.magicCurrentPerson >= this.state.magicPeopleCount) {
                // 记录魔术数字
                const magicNum = parseFloat(this.state.magicBuiltNumber);
                this.state.magicInputs.push(magicNum);

                // 更新previousValue
                this.state.previousValue = this.state.previousValue + magicNum;
                this.state.operator = '+';
                this.state.currentInput = '';
                this.state.waitingForOperand = true;

                console.log('魔术数字已添加:', magicNum);
            } else {
                // 未完成盲选就按+，退出魔术模式
                this.exitMagicMode();
                this.handleOperator('+');
            }
        }

        this.updateDisplay();
        AudioManager.playClick();
    },

    /**
     * 退出魔术模式
     */
    exitMagicMode() {
        console.log('退出魔术模式');
        this.state.magicMode = false;
        this.state.magicTarget = null;
        this.state.magicNumber = '';
        this.state.magicParts = [];
        this.state.magicCurrentPerson = 0;
        this.state.magicCurrentClick = 0;
        this.state.magicInputs = [];
        this.state.magicBuiltNumber = '';
        this.state.magicStage = 0;
    },

    /**
     * 更新显示屏
     */
    updateDisplay() {
        const displayMain = document.getElementById('displayMain');
        const displayHistory = document.getElementById('displayHistory');

        // 主显示屏
        displayMain.textContent = this.state.currentInput || '0';

        // 历史区
        let historyText = '';
        if (this.state.previousValue !== null) {
            historyText = String(this.state.previousValue);
            if (this.state.operator) {
                historyText += ` ${this.state.operator}`;
            }
            if (!this.state.waitingForOperand && this.state.currentInput) {
                historyText += ` ${this.state.currentInput}`;
            }
        }
        displayHistory.textContent = historyText;
    }
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    Calculator.init();
});
