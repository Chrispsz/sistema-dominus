(function() {
    var dragIt = function(b, params) {
        var _sp = this,
            destroyArr = [];
        var s = {
                el: document.querySelector(b),
                isScroll: params.isScroll || false,
                action: ['mousedown', 'mouseover','mousemove', 'mouseup','mouseleave'],
                // action: ['touchstart', 'touchmove', 'touchend', 'mousedown'],
                // 绑定
                binEvent: function(dom, fn,index) {
                    for (var i in s.action) {
                        if(s.action[i]=='mousemove'){
                            document.addEventListener('mousemove', fn, false)
                        }else{
                            dom.addEventListener(s.action[i], fn, false)
                            destroyArr.push({ a: s.action[i], d: dom, fn: fn })
                        }
            
                    }
                },
                // 移除绑定
                removeEvent: function(a, dom, fn) {
                    dom.removeEventListener(a, fn, false)
                },
                //获得方向
                getDirection: function(startx, starty, endx, endy) {
                    var angx = endx - startx;
                    var angy = endy - starty;
                    var result = 0;
                    var angle = s.getAngle(angx, angy);
                    if (angle >= -135 && angle <= -45) {
                        result = 1;
                    } else if (angle > 45 && angle < 135) {
                        result = 2;
                    } else if ((angle >= 135 && angle <= 180) || (angle >= -180 && angle < -135)) {
                        result = 3;
                    } else if (angle >= -45 && angle <= 45) {
                        result = 4;
                    }
                    return result;
                },
                //获得角度      
                getAngle: function(angy, angx) {
                    return Math.atan2(angy, angx) * 180 / Math.PI;
                },
                onInit: function() {
                    s.elInner = s.el.children[0].children;
                    if (s.isScroll) {
                        s.el.style.cssText = 'position:relative; overflow:hidden;';
                        s.el.children[0].style.cssText = 'position:absolute;overflow:hidden;top:0;';
                        s.option(s.el.children[0], { e: s.el.children[0], type: 'scroll' })
                    }
                  
                    for (var i = 0; i < s.elInner.length; i++) {
                        s.option(s.elInner[i].children[0], { e: s.elInner[i].children[0], index: i, type: 'drag' })
                    }
                },

                // 操作
                option: function(dom, pa) {
                        var startX = 0,
                            startY = 0,
                            oftop = 0,
                            X = 0,
                            Y = 0,
                            w = 0,
                            h = 0,
                            isTouch = false,
                            isDrag = false;
                      
                            s.binEvent(dom, function(e) {
                             
                                var e = e || window.event;
                                var pX = e.pageX,
                                    pY = e.pageY;
                                    e.preventDefault();
                                    e.stopPropagation()
                                switch (e.type) {
                                    case 'mousedown':
                                            isTouch = true,
                                            w = dom.offsetWidth,
                                            h = dom.offsetHeight,
                                            startX = pX,
                                            startY = pY,
                                            oftop = pY - dom.offsetTop;
                                        if (pa.type == 'drag') {
                                            dom.parentNode.style.cssText = "transform:scale(0.9);z-Index:1;"
                                            params.on({ event: 'start', el: pa.e, x: startX, y: startY, w: w, h: h, index: pa.index })
                                        }
                                        break;
                                    
                                    case 'mousemove':

                                        if (isTouch) {
                                         
                                            X = pX,
                                            Y = pY;
                                         
                                            // if (pa.type == 'scroll' && !isDrag) {
                                            //     dom.style.cssText += 'top:' + (pY - oftop) + 'px;';
                                            //     e.stopPropagation()
                                            // }
                                            // if (s.isScroll && !isDrag) {
                                            //     // 判断方向禁止脱出
                                            //     var direction = s.getDirection(startX, startY, pX, pY)
                                            //     if (direction == 3 || direction == 4) {
                                            //         return false
                                            //     }

                                            // }
                                            if (pa.type == 'drag') {
                                                isDrag = true;
                                                // e.stopPropagation()
                                                // if (s.isScroll) {
                                                //     s.el.parentNode.style.cssText += 'z-Index:1;'
                                                //     dom.parentNode.style.cssText = ''
                                                // } else {
                                                    s.el.style.cssText += 'z-Index:2;'
                                                    dom.parentNode.style.cssText = 'z-Index:2;'
                                                // }
                                                dom.style.cssText += 'left:' + X + 'px;top:' + Math.ceil(Y-h/1.5) + 'px;position:fixed;opacity:1;z-index:9999;';
                                                params.on({ event: 'move', el: pa.e, x: X - w / 2, y: Math.ceil(Y-h*1.3), w: w, h: h, index: pa.index })
                                            }
                                        }
                                        break;
                                    // case 'mouseleave':
                                    case 'mouseup':
                                    // console.log(X)
                                        if (!s.isScroll) s.el.style.cssText = '';
                                        // if (pa.type == 'scroll' && !isDrag) {
                                        //     var ft = dom.offsetTop,
                                        //         ota = Number(-dom.offsetHeight + dom.parentNode.offsetHeight);
                                        //     // 滚动超出弹动
                                        //     if (dom.offsetTop < ota && dom.offsetTop < 0) {
                                        //         var Stimer = setInterval(function() {
                                        //             ft += 25;
                                        //             if (ft >= 0) {
                                        //                 ft = 0;
                                        //                 clearInterval(Stimer);
                                        //             }
                                        //             if (ft >= ota) {
                                        //                 ft = ota;
                                        //                 clearInterval(Stimer);
                                        //             }
                                        //             dom.style.cssText += 'top:' + ft + 'px;';
                                        //         }, 10)
                                        //     }
                                        //     if (dom.offsetTop > 0) {
                                        //         var Stimer = setInterval(function() {
                                        //             ft -= 25;
                                        //             if (ft <= 0) {
                                        //                 clearInterval(Stimer);
                                        //                 ft = 0;
                                        //             }
                                        //             dom.style.cssText += 'top:' + ft + 'px;';

                                        //         }, 10)
                                        //     }
                                        // }
                                        if (pa.type == 'drag') {
                                            startX = dom.offsetLeft;
                                            startY = dom.offsetTop;
                                            dom.style.cssText = dom.parentNode.style.cssText = '';
                                            params.on({ event: 'end', el: pa.e, x: startX,  y: Math.ceil(Y-h*1.3), w: w, h: h, index: pa.index })
                                        }
                                        isTouch = isDrag = false;
                                    
                                        break;
                                }


                            })// -----actEvent----
                         

                            //-----bindEvent----

                    } // -----optionend----

            } // -----s-end----
            // 初始�?
        s.onInit();
        // 销毁EventListener
        _sp.destroy = function() {
            destroyArr.forEach(function(item, i) {
                s.removeEvent(item.a, item.d, item.fn);
                if (i == destroyArr.length - 1) destroyArr.splice(0, destroyArr.length);
            })
        }
    }
    window.dragIt = dragIt;
})();