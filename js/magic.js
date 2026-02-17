// 魔术算法模块 - 重写版本
const MagicAlgorithm = {
    /**
     * 获取当前时间的MMDDHHmm格式
     * @returns {string} 格式化的时间字符串（保持8位）
     */
    getCurrentTimeNumber() {
        const now = new Date();
        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hour = String(now.getHours()).padStart(2, '0');
        const minute = String(now.getMinutes()).padStart(2, '0');

        return month + day + hour + minute;
    },

    /**
     * 获取N分钟后的时间
     * @param {number} minutes - 分钟数
     * @returns {string} 格式化的时间字符串（保持8位）
     */
    getFutureTimeNumber(minutes) {
        const now = new Date();
        now.setMinutes(now.getMinutes() + minutes);

        const month = String(now.getMonth() + 1).padStart(2, '0');
        const day = String(now.getDate()).padStart(2, '0');
        const hour = String(now.getHours()).padStart(2, '0');
        const minute = String(now.getMinutes()).padStart(2, '0');

        return month + day + hour + minute;
    },

    /**
     * 格式化时间字符串为可读字符串
     * @param {string} timeString - MMDDHHmm格式的字符串
     * @returns {string} 格式化的字符串
     */
    formatTimeNumber(timeString) {
        const str = String(timeString).padStart(8, '0');
        const month = str.substring(0, 2);
        const day = str.substring(2, 4);
        const hour = str.substring(4, 6);
        const minute = str.substring(6, 8);

        return `${month}月${day}日 ${hour}:${minute}`;
    },

    /**
     * 将一个大数字按位数分配给多个人
     * @param {number} number - 需要分配的大数字
     * @param {number} peopleCount - 人数
     * @returns {string[]} - 每个人负责的数字部分（字符串数组）
     */
    splitNumberByPeople(number, peopleCount) {
        // 处理负数情况
        const isNegative = number < 0;
        const numStr = String(Math.abs(number));
        const totalDigits = numStr.length;

        // 如果数字位数小于人数，需要特殊处理
        if (totalDigits < peopleCount) {
            // 将数字拆分为单个数字，不足的补0
            const parts = [];
            for (let i = 0; i < peopleCount; i++) {
                if (i < totalDigits) {
                    parts.push(numStr[i]);
                } else {
                    parts.push('0');
                }
            }
            return parts;
        }

        // 计算每个人的基础位数和余数
        const baseDigits = Math.floor(totalDigits / peopleCount);
        const remainder = totalDigits % peopleCount;

        // 分配位数给每个人（余数分配给前面的人）
        const distribution = [];
        for (let i = 0; i < peopleCount; i++) {
            distribution.push(baseDigits + (i < remainder ? 1 : 0));
        }

        // 按分配切分数字
        const parts = [];
        let start = 0;
        for (let digits of distribution) {
            parts.push(numStr.substring(start, start + digits));
            start += digits;
        }

        // 如果是负数，第一个部分加上负号
        if (isNegative && parts.length > 0) {
            parts[0] = '-' + parts[0];
        }

        return parts;
    },

    /**
     * 验证魔术结果
     * @param {number[]} allNumbers - 所有输入的数字
     * @param {number} target - 目标值
     * @returns {boolean} 是否匹配
     */
    verifyResult(allNumbers, target) {
        const sum = allNumbers.reduce((acc, num) => acc + num, 0);
        return Math.abs(sum - target) < 0.01; // 考虑浮点数精度问题
    }
};
