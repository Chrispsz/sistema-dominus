define({
  // 获取造成状态文本
  getStateText: function (val) {
    var text = '';
    switch (val) {
      case '30000053':
        text = '倒地';
        break;
      case '30000054':
        text = '小浮空';
        break;
      case '30000055':
        text = '大浮空';
        break;
      case '30000056':
        text = '击退';
        break;
      default:
        text = '';
        break;
    }
    return text;
  },
  // 获取忍者等级图片
  getLevelImg: function (val) {
    var src = '';
    switch (val.toUpperCase()) {
      case 'SS':
        src = 'level-ss.png';
        break;
      case 'S':
        src = 'level-s.png';
        break;
      case 'A':
        src = 'level-a.png';
        break;
      case 'B':
        src = 'level-b.png';
        break;
      default:
        src = '';
        break;
    }
    return src;
  },
  // 获取忍者忍术图片
  getNinjutsuImg1: function (val) {
    if (!val) {
      return '';
    }
    var src = '';
    switch (val.trim()) {
      case '1':
        src = 'ti_icon.png';
        break;
      default:
        src = '';
        break;
    }
    return src;
  },
  getNinjutsuImg2: function (val) {
    if (!val) {
      return '';
    }
    var src = '';
    switch (val.trim()) {
      case '1':
        src = 'ren_icon.png';
        break;
      default:
        src = '';
        break;
    }
    return src;
  },
  // 获取通灵兽背景图片
  getPetBg: function (val) {
    var currentClass = '';
    switch (val.toUpperCase()) {
      case 'S':
        currentClass = 'img-pet1';
        break;
      case 'A':
        currentClass = 'img-pet2';
        break;
      case 'B':
        currentClass = 'img-pet3';
        src = '';
        break;
    }
    return currentClass;
  },
  // 获取忍者标签图片
  getTagImg: function (val) {
    var arr = [];
    for (var i = 0; i < 28; i++) {
      arr.push(i + 1);
    }
    for (var j = 0; j < arr.length; j++) {
      // 忍者标签4、10、23 、26暂无
      if (arr[j] == 4 || arr[j] == 10 || arr[j] == 23 || arr[j] == 26) {
        continue;
      }
      if (arr[j] == Number(val)) {
        return arr[j] + '.png';
      }
    }
    return '';
  },
  // 技能文字格式修改 isDes: 是否是描述
  formatSkilText: function (val, isDes) {
    var text = '';
    if (!val) {
      return '';
    }
    // 替换左括号（[ {）
    var regLeft = /\[|\【|\{/g;
    // 替换右括号（] }）
    var regRight = /\]|\】|\}/g;
    var str1 = '';
    var str2 = '';
    if (isDes) {
      var str1 = '<em class="highlight">';
      var str2 = '</em>';
    };
    text = val.replace(regLeft, str1).replace(regRight, str2);
    return text;
  },
  // 技能类型转化
  getSkillTypeText: function (val) {
    var text = '';
    switch (val) {
      case -1:
        text = '被动';
        break;
      case 1:
        text = '奥义';
        break;
      case 2:
        text = '普攻';
        break;
      case 3:
        text = '追打';
        break;
      case 4:
        text = '通灵兽';
        break;
      default:
        text = '';
        break;
    }
    return text;
  },
  // 忍者属性转换
  getSkillProperty: function (val) {
    if (!val) {
      return '';
    }
    var src = '';
    switch (val.trim()) {
      case '101':
        src = '101.png';
        break;
      case '102':
        src = '102.png';
        break;
      case '103':
        src = '103.png';
        break;
      case '104':
        src = '104.png';
        break;
      case '105':
        src = '105.png';
        break;
      default:
        src = '';
        break;
    }
    return src;
  },
})