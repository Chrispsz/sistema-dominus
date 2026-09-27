define({
  search: function (where, type) {
    var _space = this;
    var tagId = (type == 1) ? where.currentTag.id : -1,
      attackId = where.currentAttack.id,
      effectId = where.currentEffect.id,
      NinjaNnme = (type == 1) ? where.searchTxt : '',
      currentList = (type == 1) ? _space.ninjaList : (type == 2) ? _space.petList : this.msg('非法type参数');

    _space.loadStatus = false;

    // 过滤结果
    var filterResult = currentList.filter(function (ONE, index) {
      // 提取标签/追打/造成ID
      var arrTag = (ONE.ninja_tags) ? ONE.ninja_tags.split('|') : [-1];
      arrAttack = (ONE.combo_tags) ? ONE.combo_tags.split('|') : [-1],
        arrEffect = (ONE.skill_effect) ? ONE.skill_effect.split('|') : [-1];
      // 条件状态
      var tagResult = arrTag.some(function (selectId) {
        return tagId == selectId || ONE.property == tagId || tagId == -1;
      }),
        attackResult = arrAttack.some(function (selectId) {
          return attackId == selectId || attackId == -1;
        }),
        effectResult = arrEffect.some(function (selectId) {
          return effectId == selectId || effectId == -1;
        }),
        // 名字筛选
        nameResult = ONE.name.search(NinjaNnme) != -1 || NinjaNnme == '',
        // 过滤主角
        isLeading = _space.leadingList.every(function (selectId) {
          return selectId.ingame_id != ONE.ingame_id ? true : false;
        });
      // 过滤未上线角色
      // available = ONE.available_simulator == 1 && type == 1;
      available = ONE.available_simulator == 1;
      if (type == 2) available = true;
      // console.log(tagResult+','+effectResult+','+attackResult)
      if (tagResult && effectResult && attackResult && nameResult && isLeading && available) {
        // console.log(tagId+','+attackId+','+effectId)   
        if (type == 1) {
          // 检测忍者是否被使用
          ONE.used = _space.posNinjaList.some(function (posNinja) {
            return posNinja.ingame_id == ONE.ingame_id;
          })

        }
        return ONE;
      }

    })
    // 渲染  
    // console.log((type == 1) ? '忍者结果:' : '通灵兽结果:');
    // console.log(filterResult);
    _space.loadStatus = true;
    if (filterResult.length == 0) this.msg('没找到数据')
    if (type == 1) {
      _space.tempNinjaList = filterResult;
      _space.posNinjaList = [];
      _space.$nextTick(function () { _space.bindDrag(); });
    }
    if (type == 2) {
      _space.tempPetList = filterResult;
    }
  },

  setpxy: function () {
    // 储存布阵坐标
    var myBox = document.querySelector('.drag-array');
    var myBoxInner = document.querySelector('.drag-array').children[0];
    var tBox = document.querySelector('.content-right');
    var wc = document.querySelector('.wrap-con');
    for (var i in this.pos) {
      this.pos[i].x = wc.offsetLeft + myBox.offsetLeft + myBoxInner.children[i].offsetLeft;
      this.pos[i].y = myBox.offsetTop + myBoxInner.children[i].offsetTop;
      this.pos[i].w = myBoxInner.children[i].offsetWidth;
      this.pos[i].h = myBoxInner.children[i].offsetHeight;
      this.pos[i].t_x = wc.offsetLeft + tBox.offsetLeft;
      this.pos[i].t_y = tBox.offsetTop;
      this.pos[i].t_w = tBox.offsetWidth;
      this.pos[i].t_h = tBox.offsetHeight;
    }
  },
  //布阵列表拖动
  lineupDrag: function () {
    var that = this;
    if (that.dragB) that.dragB.destroy(); //销毁dragB
    that.dragB = new dragIt('.drag-array', {
      on: function (drag) {
        // console.log(drag)
        that.pos.forEach(function (item, index) {
          item.hover = false;
          // 坑里拖动检测
          if (drag.x + drag.w * 0.5 > item.x &&
            drag.x + drag.w * 0.5 < item.x + item.w &&
            drag.y + drag.h * 0.5 > Math.ceil(item.y * 1.15) &&
            drag.y + drag.h * 0.5 < Math.ceil(item.y * 1.15) + item.h) {

            var dragPos = that.pos[drag.index];
            item.hover = dragPos.active = true; //抬起时打开底座
            if (drag.event == 'end') {
              item.hover = dragPos.active = false; //抬起时关闭底座
              if (!item.el) {
                // 当前坑里没有忍者对象
                item.el = dragPos.el;
                item.num = index;
                dragPos.el = dragPos.id = '';
                dragPos.num = -1;

                that.updateLineup();
              } else {
                //有则交换位置
                var currentTmp = dragPos.el,
                  targetTmp = item.el;
                dragPos.el = item.el = '';
                setTimeout(function () {
                  item.el = currentTmp;
                  item.num = index;
                  dragPos.el = targetTmp;
                  dragPos.num = drag.index;

                  that.updateLineup();
                }, 20)

              }

            }
          }
          //坑里拖动检测-end
          //把忍者从坑里拖回列表
          if (drag.x + drag.w > item.t_x &&
            drag.x + drag.w < item.t_x + item.t_w &&
            drag.y + drag.h > item.t_y &&
            drag.y + drag.h < item.t_y + item.t_h) {
            var dragPos = that.pos[drag.index];
            if (drag.event == 'end' && dragPos.el && index == that.pos.length - 1) {
              item.hover = dragPos.active = false; //抬起是关闭底座
              // console.log(index)
              if (dragPos.el.available_Protagonist === '1') {
                that.msg('主角不能被换下');
                return false;
              }
              dragPos.active = false; //抬起是关闭底座
              if (that.tempNinjaList[dragPos.el.markIndex]) {
                that.tempNinjaList[dragPos.el.markIndex].used = false;
              }
              dragPos.el = dragPos.id = '';
              that.posStatus.rznum -= 1;
              dragPos.num = -1;
              that.updateLineup();
            }
          }
          //把忍者从坑里拖回列表-end

          if (drag.event == 'end') that.pos[drag.index].active = false; //抬起是关闭底座

        })

      },
    })
  },
  //忍者列表拖动
  bindDrag: function () {
    var that = this;
    if (that.dragA) that.dragA.destroy(); //销毁dragA 
    // init dragIt
    that.dragA = new dragIt('.ninja-list', {
      on: function (drag) {
        // console.log(drag)
        //布阵列表 
        that.showNinjaInfo = false;
        that.pos.forEach(function (item, index) {
          item.hover = false;
          // 把忍者往坑里拖
          if (drag.x + drag.w * 0.5 > item.x &&
            drag.x + drag.w * 0.5 < item.x + item.w &&
            drag.y + drag.h * 0.5 > item.y &&
            drag.y + drag.h * 0.5 < item.y + item.h) {
            item.hover = true;
            // that.showNinjaInfo=false;
            var dragNinja = that.tempNinjaList[drag.index];

            // -that.posStatus.rznum

            if (drag.event == 'end') {
              item.hover = false;
              if (item.el.available_Protagonist === '1') {
                that.msg('主角不能被替换');
                return false;
              }

              var isSameName = that.posNinjaList.some(function (posNinja) {
                if (item.el.ingame_id == dragNinja.ingame_id) {
                  return false;
                } else {
                  return posNinja.name.split('[')[0] == dragNinja.name.split("[")[0];
                }

              })
              // console.log(dragNinja.name)
              if (isSameName) {
                that.msg('不能同时上阵两个不同版本的' + dragNinja.name.split("[")[0]);
                return false;
              }

              if (!item.el) {
                if (that.posStatus.rznum >= 4) {
                  that.msg('忍者上阵超过上限');
                  return false;
                }
                that.posStatus.rznum += 1;
                if (that.posStatus.rznum == 4) {
                  that.msg('请在主角天赋查看追打连招详情');

                }
              } else {
                that.tempNinjaList[item.el.markIndex].used = false;
              }
              dragNinja.used = true;
              item.el = '';
              setTimeout(function () {
                item.el = that.formatSkillData(dragNinja); //
                item.el.markIndex = drag.index; //记录数据源位置
                item.num = index;
                that.updateLineup();
              }, 20);

              return;

            }

          }
        })
      },
    })
    that.updateLineup();
  },
  // 更新布阵数据
  updateLineup: function () {
    var that = this;
    var arr = [];
    that.posNinjaList = [];
    // 记录上阵忍者列表
    that.pos.forEach(function (item) {
      if (item.num > -1) {
        arr.push({
          el: item.el,
          num: that.getPosNinjaIndex(item.num)
        });
      }
    })
    arr.sort(function (a, b) { return a.num - b.num });
    // 给上阵忍者添加标签（按从右到左，从上往下的顺序：1手位、2手位....）
    arr.forEach(function (item, index) {
      item.id = (index + 1);
      that.pos.forEach(function (item2) {
        if (item2.num > -1 && item2.el.ingame_id == item.el.ingame_id) {
          item2.id = item.id;
        }
      })
      // 全局存储上阵忍者列表（用于追打详情计算）
      that.posNinjaList.push(item.el);
    })
  },
  // 下拉框点击 selectType: 1、主角，2、通灵兽
  toggleSelect: function (listType, type) {
    var filterObj = {};
    filterObj = (type == 1) ? this.ninjaFilter : (type == 2) ? this.petFilter : this.msg('Type参数错误');

    filterObj.listType = Number(listType);
    filterObj.showList = true;
    switch (filterObj.listType) {
      // 标签列表
      case 1:
        filterObj.list = selectTagList;
        filterObj.currentId = filterObj.currentTag.id;
        break;
      // 追打列表
      case 2:
        filterObj.list = selectAttackList;
        filterObj.currentId = filterObj.currentAttack.id;
        break;
      // 造成列表
      case 3:
        filterObj.list = selectEffectList;
        filterObj.currentId = filterObj.currentEffect.id;
        break;
    }
  },
  // 下拉列表选择 type: 1、主角，2、通灵兽
  selectItem: function (item, type) {
    var filterObj = {};
    filterObj = (type == 1) ? this.ninjaFilter : (type == 2) ? this.petFilter : this.msg('Type参数错误');

    filterObj.currentId = item.id;
    filterObj.showList = false;
    switch (filterObj.listType) {
      // 标签列表
      case 1:
        filterObj.currentTag = item;
        break;
      // 追打列表
      case 2:
        filterObj.currentAttack = item;
        break;
      // 造成列表
      case 3:
        filterObj.currentEffect = item;
        break;
    }
    this.search(filterObj, type);
  },
})