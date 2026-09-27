require(['//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/app_required/filters.js', //filters过滤功能功能
  '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/app_required/get_format.js', // methods 获取请求数据和格式化功能
  '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/app_required/search_drag.js',// methods筛选和拖动
  '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/app_required/view.js'], // methods 视图交互
  function (filters, get_format, search_drag, view) {
    var vm = new Vue({
      el: '#app',
      data: {
        /*----- **************** 通用变量 start **************** -----*/
        // 忍者头像、技能图标地址前缀
        urlNinjaOnline: '//game.gtimg.cn/images/hyrzol/act/a2018ninjaresource/',
        // 通灵兽头像、技能图标地址前缀
        urlPetOnline: '//game.gtimg.cn/images/hyrzol/act/a20181218tls/',
        // 本地路径前缀
        urlLocal: '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/',
        //消息提示
        msgText: '',
        // 获取屏幕高度
        clientHeight: { height: window.innerHeight + 'px' },
        // 主角/无主模式
        isLeadingMode: true,
        /* ----- **************** 通用变量 end  **************** ----- */
        /*  ----- ****************忍者列表拖动 声明  start**************** ----- */
        // 列表拖动功能
        dragA: null,
        dragB: null,
        // 布阵
        pos: [
          // hover：格子选择颜色 el：忍者数据
          { id: '', hover: false, el: '', num: -1, active: false, current: 0 },
          { id: '', hover: false, el: '', num: -1, active: false, current: 0 },
          { id: '', hover: false, el: '', num: -1, active: false, current: 0 },
          { id: '', hover: false, el: '', num: -1, active: false, current: 0 },
          { id: '', hover: false, el: '', num: -1, active: false, current: 0 },
          { id: '', hover: false, el: '', num: -1, active: false, current: 0 },
          { id: '', hover: false, el: '', num: -1, active: false, current: 0 },
          { id: '', hover: false, el: '', num: -1, active: false, current: 0 },
          { id: '', hover: false, el: '', num: -1, active: false, current: 0 }
        ],
        // 布阵忍者列表
        posNinjaList: [],
        //布阵状态（所用的参数都放着）
        posStatus: {
          rznum: 0,//当前数量，
          active: false,
          lead: ''//主角id
        },
        //返回
        flags: true,
        //无主切换
        notingSele: false,
        personStyle: '',
        isActive: false,
        isCurrent: false,
        loadStatus: false,
        // ispet: true,
        /* ----- ****************忍者列表拖动 声明  end**************** -----  */

        /* ----- ****************忍者列表模块 start**************** ----- */
        // 显示初始模块
        showInitModule: true,
        //显示当前忍者技能详情
        currentInfomation: false,
        currentInfomation2:false,
        //当前忍者技能详情内容
        currentNinjaSkillInfo: {},
        // 显示忍者详情
        showNinjaInfo: false,
        //记录忍者回合数据
        ninjaRound: {},
        // 忍者列表
        tempNinjaList: [],
        ninjaList: [],
        // 忍者初始列表
        // ninjaInitList: [],
        // 当前忍者信息
        currentNinjaInfo: {},
        // 忍者筛选条件
        ninjaFilter: {
          // 文本框输入
          searchTxt: '',
          // 下拉列表
          list: [],
          listType: 2, // 当前列表类型 1、标签，2、追打，3、造成
          // 当前类型列表选择项
          currentId: -1,
          // 当前选择的标签
          currentTag: { id: -1, text: '全部' },
          // 当前选择的追打
          currentAttack: { id: -1, text: '全部' },
          // 当前选择的造成
          currentEffect: { id: -1, text: '全部' },
          // 列表显示/隐藏
          showList: false,
          showInput: false
        },
        //名人、三代火影特殊立绘处理
        specialNinja: false,
        /* ----- ****************忍者列表模块 end**************** ----- */

        /* ----- ****************主角天赋模块 start**************** ----- */
        // 显示主角选择列表
        showLeadingList: false,
        // 当前主角
        currentLeading: {},
        // 当前主角列表索引
        currentLeadingIndex: 0,
        // 主角列表
        leadingList: [
          { ingame_id: '14001301', src: '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-s.png', data: {}, iconImg: '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/icon-head-s.png' },
          { ingame_id: '14001201', src: '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-l.png', data: {}, iconImg: '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/icon-head-l.png' },
          { ingame_id: '14001101', src: '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-f.png', data: {}, iconImg: '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/icon-head-f.png' },
          { ingame_id: '14001401', src: '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-h.png', data: {}, iconImg: '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/icon-head-h.png' },
          { ingame_id: '14001501', src: '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/person-img-t.png', data: {}, iconImg: '//game.gtimg.cn/images/hyrzol/cp/a20181229mnq/icon-head-t.png' },
        ],
        // 主角技能列表
        leadingSkillList: [],
        /* ----- ****************主角天赋模块 end**************** ----- */

        /* ----- ************追打详情模块 start*********** ----- */
        // 连招功能// 连招对象实例
        combo: null,
        // 已上阵忍者列表
        battleList: [],
        // 当前手位忍者
        currentBattle: {
          upanishad: [],
          general: []
        },
        // 当前手位忍者索引值
        currentBattleIndex: 0,
        //当前 
        /* ----- ****************追打详情模块 end**************** ----- */

        /* ----- ****************通灵兽模块 start**************** ----- */
        // 通灵兽列表
        tempPetList: [],
        petList: [],
        // 通灵兽初始列表
        petInitList: [],
        // 当前通灵兽信息
        currentPetInfo: {},
        // 显示通灵兽详情
        showPetInfo: false,
        // 显示通灵兽列表
        showPetList: false,
        //显示添加通灵兽+号
        showPetAdd: true,
        // 通灵兽筛选条件
        petFilter: {
          // 下拉列表
          list: [],
          listType: 2, // 当前列表类型 2、追打，3、造成
          // 当前类型列表选择项
          currentId: -1,
          // 当前选择的追打
          currentAttack: { id: -1, text: '全部' },
          // 当前选择的造成
          currentEffect: { id: -1, text: '全部' },
          // 列表显示/隐藏
          showList: false,
        },
        /* ----- ****************通灵兽模块 end**************** ----- */

      },
      created: function () {
        Object.assign(this, search_drag, get_format, view)
        Object.assign(this.$options.methods, search_drag, get_format, view)
        Object.assign(this.$options.filters, filters)
        Object.assign(this.$options.directives)
        // console.log(this)
      },
      mounted: function () {
        // 视图重置（更新坐标）
        this.setview();
        // 初始化主角信息
        this.initLeadInfo();
        // 获取忍者列表   
        this.getNinjaList();
        // 获取通灵兽列表
        this.getPetList();

      },
      methods: {
        setview: function () {
          var that = this;
          window.onresize = function (i) {
            that.clientHeight.height = window.innerHeight + 'px';
            that.setpxy();// console.log(that.pos)
          }
          window.onresize();
          // document.body.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });
          window.addEventListener("orientationchange", function () { location.reload() }, false);
        },
        // 消息提示
        msg: function (str) {
          var _this = this;
          this.msgText = str;
          setTimeout(function () {
            _this.msgText = '';
          }, 1500)
        },
        // 获取主角数据详情 
        initLeadInfo: function (fn) {
          var that = this;
          this.currentLeading = this.leadingList[this.currentLeadingIndex];
          // this.currentLeading = this.leadingList[0];
          that.pos.forEach(function (item) {
            if (that.tempNinjaList[item.el.markIndex]) {
              that.tempNinjaList[item.el.markIndex].used = false;
            }
            item.el = '';
            item.id = '';
            item.num = -1;
          })
          this.getNinjaInfo(this.currentLeading.ingame_id, function (res) {
            that.currentLeading.data = that.formatSkillData(res);
            that.posStatus.rznum = 1;
            that.pos[4].el = that.currentLeading.data;
            that.pos[4].id = '';
            that.pos[4].num = 4;
            that.updateLineup();

            // that.search(that.ninjaFilter, 1);
            if (fn) {
              fn();
            } else {
              //绑定阵列拖动
              that.lineupDrag();
            }
          });
        },
        // 全局关闭弹窗处理
        closeAllPop: function () {
          this.flags = true;
          this.showInitModule = true;
          this.showNinjaInfo = false;
          this.leadingTalenttoggl = true;
          this.showLeadingList = false;
          this.ninjaFilter.showList = false;
          this.isActive = false;
          this.currentInfomation = false;
          this.showPetList = false;
        },
        //点击追打页关闭的弹窗
        closeAttack: function () {
          this.showPetInfo = false;
          this.showPetList = false;
          this.showNinjaInfo = false;
          this.showLeadingList = false;
          this.currentInfomation = false;
          this.petFilter.showList = false;
        },
      }
    })
  });