
/* 
  连招对象 
  @param { Array } [{}] 忍者数组
*/
function Combo () {
  // this.ninjaList = json;
  // this.updateNinjaList();
}

/* 
  忍者数据格式化，在原有对象上追加upanishad字段和general字段
  @param {number} index 当前需要格式化的忍者索引值
*/
Combo.prototype.format = function (item) {
  // json.forEach((item) => {
  // 奥义连招列表
  item.upanishad = [];
  // 普攻连招列表
  item.general = [];
  // 追打列表
  item.attackList = [];

  // 奥义连招列表
  item.upanishad.push(item.skillList[0] || {})
  // 普攻连招列表
  item.general.push(item.skillList[1] || {})
  // 追打列表
  item.skillList.forEach(function (val, i) {
    if (val.attack_state) {
      item.attackList.push({
        // 追打技能的追打状态
        attack_state: val.attack_state,
        // 追打技能对应的技能id
        attack_skill_id: val.skill_id,
      });
    }
  })
  // });
}
/* 
  忍者数据数据更新
  @param { Array } newArr 场上最新忍者数据
*/
Combo.prototype.updateNinjaList = function (newArr, fn) {
  var that = this;
  this.ninjaList = newArr || this.ninjaList;
  if (this.ninjaList.length > 4) {
    alert('最多只能上阵4个忍者');
    return
  }
  this.ninjaList.forEach(function (item) {
    that.format(item);
  })
  this.setCombo();
  if (fn) fn(this.ninjaList)
}

// 设置连招
Combo.prototype.setCombo = function () {
  var that = this;
  // 当前选中忍者
  var currentNinja = {};
  // 循环忍者列表
  var loopRole = function () {
    for (i = 0; i < that.ninjaList.length; i++) {
      currentNinja = that.ninjaList[i];

      // 奥义连招列表
      loopCheckCombo(1);
      // 普攻连招列表
      loopCheckCombo(2);
    }
  }
  /* 
    循环检测连招
    @param { Number } type 连招列表类型 1、奥义，2、普攻
  */
  var loopCheckCombo = function (type) {
    var state = getCreateState(type);
    if (state) {
      var flag = matchCreateState(state, type);
      if (flag) {
        loopCheckCombo(type);
      }
    }
  }
  /* 
    获取忍者造成状态
    @param { Number } type 连招列表类型 1、奥义，2、普攻 
    @return { Number } 造成状态 30000053、倒地，30000054、小浮空，30000055、大浮空，30000056、击退，
  */
  var getCreateState = function (type) {
    // 造成状态
    var state = '';
    // 1、倒地，2、击退
    if (type == 1) {
      // 奥义造成状态
      state = currentNinja.upanishad[currentNinja.upanishad.length - 1].effect;
    } else if (type == 2) {
      // 普攻造成状态
      state = currentNinja.general[currentNinja.general.length - 1].effect;
    }
    return state
  }
  /* 
    匹配造成状态
    @param { Number } state 造成状态 
    @param { Number } type 1、奥义，2、普攻
    @return { Boolean } 追打状态是否成功 true/false
  */
  var matchCreateState = function (state, type) {
    for (var i = 0; i < that.ninjaList.length; i++) {
      var item = that.ninjaList[i];
      for (var j = 0; j < item.attackList.length; j++) {
        if (state == item.attackList[j].attack_state) {
          // 追打成功，更新连招列表，
          if (updateComboList(item, item.attackList[j].attack_skill_id, type)) {
            return true;
          } else {
            continue;
          }
        } else {
          continue;
        }
      }
    }
    return false;
  }
  /* 
    更新连招列表
    @param { Object } item 追击当前造成状态的忍者数据
    @param { Number } skillId 追打技能id
    @param { Number } type 连招列表类型 1、奥义，2、普攻
    @return { Boolean } 返回更新状态 true/false
  */
  var updateComboList = function (item, skillId, type) {
    // 技能使用次数
    var currentTimes = 0;
    if (type === 1) {
      // 获取需要追加的技能在连招列表中出现次数
      currentNinja.upanishad.forEach(function (val) {
        if (val.skill_id == skillId) {
          currentTimes++;
        }
      })
      var data = getSkillData(item, skillId, currentTimes);
      if (data) {
        currentNinja.upanishad.push(data);
        return true;
      }
    } else if (type === 2) {
      currentNinja.general.forEach(function (val) {
        if (val.skill_id == skillId) {
          currentTimes++;
        }
      })
      var data = getSkillData(item, skillId, currentTimes);
      if (data) {
        currentNinja.general.push(data);
        return true;
      }
    }
    return false;
  }
  /* 
    获取当前忍者技能
    @param { Object } item 忍者数据
    @param { Number } id 需要匹配的技能id
    @return { Object } 技能数据对象
  */
  var getSkillData = function (item, id, times) {
    // 匹配的技能在使用次数范围内时，返回该技能数据
    for (var i = 0; i < item.skillList.length; i++) {
      if (item.skillList[i].skill_id == id) {
        if (times < item.skillList[i].attack_times) {
          return item.skillList[i];
        }
      }
    }
    return null;
  }
  loopRole();
}
/* 
  获取忍者信息
  @return { Array } 忍者列表
*/
// Combo.prototype.getNinjaList = function (fn) {
//   if (fn) fn(this.ninjaList)
// }
// 获取最大连击数
Combo.prototype.getMaxComboTimes = function () {
  var max = 0;
  this.ninjaList.forEach(function (item) {
    var count = Math.max(item.upanishad.length, item.general.length)
    max = count > max ? count : max;
  });
  return max;
}