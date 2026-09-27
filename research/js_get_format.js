define({

  /*
    获取指定忍者数据详情currentBattle
    @param {stirng} id 忍者id
    @param {number} index 当前忍者的位置，0~3
    @param {function} fn 回调
  */
  getNinjaInfo: function (id, fn) {
    $.ajax({
      url: '//hyrzol.qq.com/zlkdatasys/ninja_detail_v2_jp/' + id + '.json',
      dataType: 'jsonp',
      jsonpCallback: 'getNinjaData',
      success: function (res) {
        if (fn) {
          fn(res)
        }
      }
    });
  },
  // 获取忍者列表
  getNinjaList: function () {
    var that = this;
    $.ajax({
      url: '//hyrzol.qq.com/zlkdatasys/ninja_form_list_jp/list.json',
      dataType: 'jsonp',
      jsonpCallback: 'getFormList',
      success: function (res) {
        that.ninjaList = res;
        // that.ninjaInitList = res;
        that.search(that.ninjaFilter, 1); //筛选数据

      }
    })
  },
  // 获取通灵兽列表
  getPetList: function () {
    var that = this;
    $.ajax({
      url: '//hyrzol.qq.com/zlkdatasys/tls_list/list.json',
      dataType: 'jsonp',
      jsonpCallback: 'getTlsList',
      success: function (res) {

        // that.petList = that.formatPetList(res);   
        that.petList = res;         
        // that.tempPetList = that.formatPetList(res);
        that.search(that.petFilter, 2); //筛选数据

      }
    })
  },
  // 获取指定通灵兽详情
  getPetInfo: function (id, fn) {
    $.ajax({
      url: '//hyrzol.qq.com/zlkdatasys/tls_jp/' + id + '.json',
      dataType: 'jsonp',
      jsonpCallback: 'getTlsData',
      success: function (res) {
        if (fn) {
          fn(res)
        }
      }
    })
  },
  formatPetList: function (json) {
    var that = this;
    var arr = [];
    var comboArr = [];
    var effectArr = [];
    json.forEach(function (item) {
      comboArr = [];
      effectArr = [];
      that.formatSkillData(item, 1).skillList.forEach(function (val) {
        // 追打状态
        if (val.attack_state) {
          var id = '';
          switch (val.attack_state) {
            case '30000053':
              id = '1';
              break;
            case '30000054':
              id = '2';
              break;
            case '30000055':
              id = '3';
              break;
            case '30000056':
              id = '7';
              break;
            default:
              id = '';
              break;
          }
          comboArr.push(id);
        }
        // 造成状态
        if (val.effect) {
          effectArr.push(val.effect);
        }
      })
      item.combo_tags = comboArr.join('|');
      item.skill_effect = effectArr.join('|');
      arr.push(item)
    });
    return arr;
  },
  // 技能数据格式化 item: 原始数据，type 原始数据类型 -1、主角，0、忍者，1、通灵兽
  formatSkillData: function (item, type) {
    if (type != -1) {
      // 所有技能列表
      item.skillList = [];
    }
    // 处理字符串  '1 | 2' => 1、2
    var dealStr = function (str, i) {
      var arr = [];
      if (!str) {
        return '';
      }
      arr = str.split('|') || [];
      return (arr[i] || '').trim();
    }
    // 处理技能字段
    var dealSkillItem = function (i, j) {
      // 技能数据合并
      var skillItem = {
        skill_id: item['skill_' + i + '_id'],
        skill_name: item['skill_' + i + '_name'],
        skill_des: item['skill_' + i + '_des'],
        skill_tags: item['skill_' + i + '_tags'],

        // 造成状态
        effect: '',
        // 追打状态
        attack_state: '',
        // 忍者序号（id）
        ninja_id: item.id,
        // 通灵兽id
        pet_id: '',
        // 当前类型技能图标（1：奥义，2：普攻，>=3：追打/被动....）
        skill_num: i,
        // 主角当前类型技能图标索引（奥义：1-1,1-2,1-3，普攻：2-1,2-2，2-3）
        skill_num2: 1,
        // 技能追打次数
        attack_times: 1,
        // 技能类型标识（-1：被动，1：奥义，2：普攻，3：追打，4，通灵兽）
        skill_type: -1, //-1、被动，1、奥义，2、普攻，3、追打，
        // 是否主角
        available_Protagonist: item.available_Protagonist || ''
      };
      var updateStatus = function (item, k) {
        skillItem.attack_state = dealStr(item.attack_state, k);
        skillItem.attack_times = dealStr(item.attack_times, k) || 1;
        skillItem.effect = dealStr(item.attack_effect, k);
        skillItem.skill_type = 3;
      }
      // 可追打的技能
      var attackSkillIds = item.attack_skill_id && item.attack_skill_id.split('|') || [];
      attackSkillIds.forEach(function (val, k) {
        if (j) {
          if (val.trim() == item['skill_' + i + '_' + j + '_id']) {
            updateStatus(item, k);
          }
        } else {
          if (val.trim() == item['skill_' + i + '_id']) {
            updateStatus(item, k);
          }
        }
      })
      if (j) {
        skillItem.skill_id = item['skill_' + i + '_' + j + '_id']
        skillItem.skill_name = item['skill_' + i + '_' + j + '_name']
        skillItem.skill_des = item['skill_' + i + '_' + j + '_des']
        skillItem.skill_tags = item['skill_' + i + '_' + j + '_tags']
        skillItem.skill_note = item['skill_' + i + '_' + j + '_note'],

          skillItem.skill_num2 = j
      }
      return skillItem;
    }
    for (var i = 1; i >= 1; i++) {
      var skillItem = {};
      if (item['skill_' + i + '_id']) {
        // 主角技能列表
        if (item.available_Protagonist == '1' && type == -1 && this.leadingSkillList.length < i) {
          // 主角每种技能数为3 奥义1,2,3  普攻1,2,3  
          var arr = [];
          // 技能数据合并
          for (var j = 1; j <= 3; j++) {
            skillItem = dealSkillItem(i, j)
            // 奥义技能
            if (i == 1) {
              skillItem.attack_times = 1;
              skillItem.effect = item['upanishad_effect' + i + '_' + j] || '';
              skillItem.skill_type = 1;
            }
            // 普攻技能
            if (i == 2) {
              skillItem.attack_times = 1;
              skillItem.effect = item['normal_effect' + i + '_' + j] || '';
              skillItem.skill_type = 2;
            }
            arr.push(skillItem)
          }
          this.leadingSkillList.push({
            list: arr,
            skill_type: skillItem.skill_type,
            skill_num2: 1,
            isPet: type > 0 ? 1 : 0
          })
        } else {
          // 技能数据合并
          skillItem = dealSkillItem(i)
          // 通灵兽
          if (type == 1) {
            skillItem.isPet = 1;
            skillItem.ninja_id = this.currentLeading.data.id;
            skillItem.pet_id = item.id;
            skillItem.skill_num2 = i;
          } else {
            // 奥义/普攻技能
            if (i == 1) {
              skillItem.attack_times = 1;
              skillItem.effect = item.upanishad_effect || '';
              skillItem.skill_type = 1;
              skillItem.skill_note = item.note1;
            }
            if (i == 2) {
              skillItem.attack_times = 1;
              skillItem.effect = item.normal_effect || '';
              skillItem.skill_type = 2;
            }
          }
          item.skillList.push(skillItem);
        }
      } else {
        return item;
      }
    }
    return {};
  },
  getPosNinjaIndex: function (index) {
    var i = 4;
    switch (index) {
      case 0:
        i = 6;
        break;
      case 1:
        i = 3;
        break;
      case 2:
        i = 0;
        break;
      case 3:
        i = 7;
        break;
      case 4:
        i = 4;
        break;
      case 5:
        i = 1;
        break;
      case 6:
        i = 8;
        break;
      case 7:
        i = 5;
        break;
      case 8:
        i = 2;
        break;
    }
    return i
  },
})