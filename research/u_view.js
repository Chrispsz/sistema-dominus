define({
  //点击已使用
  btnOff: function () {
    this.msg('天赋使用中');
    this.showPetList = false;

  },
  //布阵点击谈起
  clickUp: function (item, e) {
    item.hover = item.active = false;
    if (e.target.className == 'drag-box') {
      e.target.parentNode.style.cssText = ''
    } else {
      e.target.style.cssText = '';
    }
  },
  // 查看忍者详情
  viewNinjaInfo: function (item, type, e) {
    if (!type) {
      if (e.target.className == 'drag-box') {
        e.target.parentNode.style.cssText = ''
      } else {
        e.target.style.cssText = '';
      }
    }
    // 获取忍者详情
    // that.getNinjaInfo(item.ingame_id, function (res) {
    if (item.available_Protagonist == '1') {
      this.currentNinjaInfo = this.currentLeading.data;
    } else {
      this.currentNinjaInfo = this.formatSkillData(item);
    }
    //记录回合数据
    this.ninjaRound = this.currentNinjaInfo;
    this.showNinjaInfo = true;
    this.isActive = type || false
    // });
  },
  // 主角天赋点击
  leadingTalent: function () {
    var that = this;
    this.flags = false;
    this.showInitModule = false;
    this.showNinjaInfo = false;
    if (!this.combo) {
      this.combo = new Combo();
    }
    if (this.isLeadingMode) {
      // 格式化主角技能列表
      if (this.leadingSkillList.length <= 0) {
        this.formatSkillData(this.currentLeading.data, -1);
      }
    }
    this.updateBattleList();
  },
  // 选择主角
  selectLeading: function (item, index) {
    var that = this;
    that.notingSele = false;
    //判断主角天赋的头像
    that.isCurrent = false;
    // 记录旧主角的信息（主要记录是否有通灵兽）
    var temp = that.currentLeading.data;
    this.showLeadingList = false;
    this.leadingSkillList = [];
    // 获取新主角基本信息
    this.currentLeading = item;
    this.currentLeadingIndex = index
    // 如果当前是无主模式，直接初始化主角信息
    if (!that.isLeadingMode) {
      that.initLeadInfo(function () {
        that.isLeadingMode = true;
        that.formatSkillData(that.currentLeading.data, -1);
        if (!that.combo) {
          that.combo = new Combo();
        }
        that.updateBattleList();
      });
    } else {
      this.getNinjaInfo(item.ingame_id, function (res) {
        // 获取新主角详细信息
        that.currentLeading.data = that.formatSkillData(res);
        // 更新主角技能列表
        that.formatSkillData(that.currentLeading.data, -1);

        // 同步更新上阵列表主角的信息
        that.posNinjaList.forEach(function (val, index, array) {
          if (val.available_Protagonist == '1') {
            array[index] = that.currentLeading.data;
            // 将通灵兽数据追加到新主角信息中
            if (temp.hasPet) {
              array[index].hasPet = temp.hasPet;
              that.selectPet(that.currentPetInfo, temp.skillList[temp.skillList.length - 1].skill_num2 - 1);
            }
          }
        });
        // 更新布阵列表信息
        that.pos.forEach(function (val, index, array) {
          if (val.el.available_Protagonist == '1') {
            array[index].el = that.currentLeading.data;
          }
        });
        that.isLeadingMode = true;

        that.updateBattleList();
      });
    }
  },
  //主角弹窗切换
  btnLeadingShow: function () {
    this.showLeadingList = !this.showLeadingList;
    this.currentInfomation = false;
    this.showPetInfo = false;
    this.showPetList = false;
    this.showNinjaInfo = false;
    this.currentInfomation = false;
    this.petFilter.showList = false;
  },
  // 主角技能切换
  leadingSkillToggle: function (index, index2) {
    var that = this;
    this.leadingSkillList[index].skill_num2 = index2 + 1;
    this.currentLeading.data.skillList[index] = this.leadingSkillList[index].list[index2];
    // 将上阵列表主角技能更新为选中技能
    this.posNinjaList.forEach(function (val) {
      if (val.available_Protagonist == '1') {
        val = that.currentLeading.data;
      }
    });
    // 更新布阵列表信息
    that.pos.forEach(function (val, index, array) {
      if (val.el.available_Protagonist == '1') {
        array[index].el = that.currentLeading.data;
      }
    });
    this.updateBattleList(true);
  },
  // 点击通灵兽按钮
  clickShowPetList: function () {
    this.currentInfomation = false;
    this.showPetList = true;
    this.showNinjaInfo = false;
    this.isActive = true;
    this.showPetInfo = false;
    this.showLeadingList = false;
  },
  // 选择通灵兽
  selectPet: function (item, i) {
    var that = this;
    var num = 0;
    this.showPetInfo = false;
    // this.showPetList = false;
    this.showPetAdd = false;
    if (item == null) {
      this.showPetAdd = true;
    }
    if (item) {
      that.currentPetInfo = that.formatSkillData(item, 1);
    } else {
      that.currentPetInfo = {};
    }
    this.posNinjaList.forEach(function (val) {
      if (val.available_Protagonist == '1') {
        if (item) {
          val.hasPet = true;
          that.currentLeading.data = val;
          that.leadingSkillList.forEach(function (v, index) {
            if (v.isPet) {
              num = index
            }
          })
          // 主角技能列表追加宠物技能
          that.leadingSkillList.splice(num || that.leadingSkillList.length, 1, {
            list: that.currentPetInfo.skillList,
            skill_type: 4,
            skill_num2: (i + 1) || 1,
            isPet: 1
          })
          that.currentLeading.data.skillList[that.leadingSkillList.length - 1] = that.currentPetInfo.skillList[i || 0];
        } else {
          if (val.hasPet) {
            that.leadingSkillList.splice(that.leadingSkillList.length - 1, 1);
            val.skillList.splice(val.skillList.length - 1, 1);
          }
          val.hasPet = false;
        }
      }
    });
    if (!i && i !== 0) {
      this.updateBattleList();
    }
  },
  // 查看通灵兽详情
  viewPetInfo: function (item) {
    console.log(item)
    var that = this;
    that.showPetInfo = false;
    // this.getPetInfo(item.data.game_id, function (res) {
    that.currentPetInfo = this.formatSkillData(item, 1);
    that.showPetInfo = true;
    // });
  },
  //查看当前技能详情
  currentSkillInfo: function (item2) {
    var that = this;
    that.currentInfomation = true;
    that.currentNinjaSkillInfo = item2;
  },
  //查看当前忍者追打技能详情
  currentAttackSkillInfo: function (item) {
    var that = this;
    that.currentInfomation = true;
    that.currentInfomation2 = true;
    that.currentNinjaSkillInfo = item;
    // console.log(that.currentNinjaSkillInfo)
  },
  // 更新忍者追打详情
  // flag：是否停留在当前tab（打开追打详情会默认切换到主角tab）  true/false
  updateBattleList: function (flag) {
    var that = this;
    // 更新列表
    if (this.posNinjaList.length > 0) {
      this.combo.updateNinjaList(this.posNinjaList, function (items) {
        that.battleList = [];
        items.forEach(function (item, index) {
          Vue.set(that.battleList, index, item);
          if (that.isLeadingMode) {
            if (item.available_Protagonist == '1' && !flag) {
              that.currentBattleIndex = index;
              that.currentBattle = that.battleList[index];
            }
          } else {
            that.currentBattleIndex = index;
            that.currentBattle = that.battleList[index];
          }
        })
      })
    }
  },
  // 追打详情切换tab
  changeTab: function (index) {
    this.currentBattleIndex = index;
    this.currentBattle = this.battleList[index];
  },
  // 无主模式
  noLeading: function () {
    var that = this;
    that.notingSele = true;
    this.isLeadingMode = false;
    that.pos.forEach(function (item) {
      if (that.tempNinjaList[item.el.markIndex]) {
        that.tempNinjaList[item.el.markIndex].used = false;
      }
      item.el = '';
      item.id = '';
      item.num = -1;
    })
    that.battleList = [];
    that.currentBattle = {
      upanishad: [],
      general: []
    };
    that.currentBattleIndex = -1;
    that.leadingSkillList = [];
    that.posNinjaList = [];
    that.currentLeading = {};
    that.posStatus.rznum = 0;
    that.isCurrent = true;
  },
  // 布阵信息重置
  reset: function () {
    var that = this;
    this.combo = null;
    this.isLeadingMode = true;
    this.leadingSkillList = [];
    this.showPetAdd = true;
    this.notingSele = false;
    this.currentLeadingIndex = 0;
    this.initLeadInfo();

  },
})