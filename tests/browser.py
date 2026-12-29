"""Portable end-to-end checks for the built web app. Use a disposable browser."""
import argparse
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('url', nargs='?', default='http://127.0.0.1:3000/')
parser.add_argument('--engine', choices=['chromium','webkit'], default='chromium')
parser.add_argument('--mode', action='append', choices=['desktop', 'mobile', 'map', 'msaa'])
parser.add_argument('--panorama', action='store_true', help='load the optional external panorama once')
parser.add_argument('--screens', type=Path)
parser.add_argument('--single', type=Path, help='test a single HTML without network access')
args = parser.parse_args()
if args.screens:
    args.screens.mkdir(exist_ok=True, parents=True)


def screen(page, name):
    if args.screens:
        page.screenshot(path=args.screens / (name + '.jpg'), quality=93)


def search(page, q):
    page.fill('#find', q)
    page.press('#find', 'Enter')
    page.wait_for_selector('#visit')


def desktop(page):
    assert 'Ленина' in page.inner_text('#where')
    screen(page, 'start')
    page.mouse.click(576, 360)
    page.wait_for_selector('#house')
    assert 'Ленина, 21' in page.inner_text('#house')
    assert page.locator('#house [data-entry]').count() >= 5
    screen(page, 'house')
    page.click('#house-near')
    page.wait_for_function('!!walk.controller.stroll')
    assert page.evaluate('walk.guide.route.length < 80')
    page.wait_for_function('walk.p.z>9.6')
    page.click('#follow')
    page.wait_for_function('!walk.controller.stroll && !walk.fast')
    page.keyboard.press('KeyJ')
    page.wait_for_function('!!walk.controller.stroll')
    page.keyboard.press('KeyA')
    page.wait_for_function('!walk.controller.stroll')
    page.click('#targetBadge')
    print('3D picking, assisted walking, pausing and manual override passed')
    x0 = page.evaluate('walk.p.x')
    page.keyboard.down('d')
    page.wait_for_function('x=>Math.abs(walk.p.x-x)>.4', arg=x0)
    page.keyboard.up('d')
    page.wait_for_function('!walk.fast')
    yaw = page.evaluate('walk.p.yaw')
    page.mouse.move(670, 357)
    page.mouse.down()
    page.mouse.move(370, 340, steps=6)
    page.mouse.up()
    page.wait_for_function('a=>Math.abs(walk.p.yaw-a)>.5&&!walk.fast', arg=yaw)
    print('Walking and mouse look passed')
    page.keyboard.press('KeyM')
    page.fill('#find', '55.75, 37.61')
    assert 'за пределами' in page.inner_text('#results')
    search(page, 'https://2gis.ru/komsomolsk?m=137.008%2C50.55%2F17')
    assert page.input_value('#coordinates') == '50.550000, 137.008000'
    assert page.evaluate('Math.hypot(walk.ui.map.selected.x,walk.ui.map.selected.z)<.001')
    # Exercise selection fallback without changing the system clipboard.
    page.evaluate('Object.defineProperty(navigator,"clipboard",{value:undefined,configurable:true})')
    page.click('#copy-coordinates')
    page.wait_for_selector('#coordinates')
    assert page.evaluate('document.activeElement.id==="coordinates"')
    page.evaluate('delete navigator.clipboard')
    screen(page, 'coordinates')
    search(page, 'пр-т Ленина 21')
    page.click('#co-located summary')
    assert page.locator('#co-located button').count() >= 5
    screen(page, 'directory')
    page.locator('#co-located button', has_text='Людмила').click()
    assert page.inner_text('#selection h3') == 'Людмила'
    page.click('#bookmark')
    assert page.evaluate('walk.ui.saved.length') == 1
    page.click('#satellite')
    page.wait_for_function('walk.ui.map.satellite && !!walk.ui.map.ortho')
    page.mouse.move(770, 250)
    page.mouse.wheel(0, -450)
    page.wait_for_timeout(300)
    screen(page, 'satellite')
    page.click('#target')
    page.wait_for_function('!!walk.guide.route')
    page.click('#targetBadge')
    assert page.evaluate('!walk.guide.route && !walk.destination')
    page.click('#open-map')
    page.locator('.result').nth(1).click()
    page.click('#target')
    page.wait_for_function('walk.guide.route?.length>2500')
    page.click('#open-map')
    screen(page, 'route')
    page.locator('.result').nth(1).click()
    page.click('#visit')
    page.wait_for_function('!walk.busy && !walk.paused && walk.p.z>2000')
    print('Directory, route, satellite and teleport passed')
    page.click('#time')
    page.click('[data-time="3"]')
    page.wait_for_function('walk.g.mode===3 && walk.g.uniforms.rain.value===1')
    screen(page, 'after-rain')
    assert page.evaluate('walk.g.renderer.getContext().getError()') == 0
    page.keyboard.press('KeyT')
    page.wait_for_function('walk.g.mode===0 && walk.g.uniforms.rain.value===0')
    page.click('#time')
    page.click('[data-time="1"]')
    page.wait_for_function('walk.g.mode===1')
    page.click('#audio')
    page.wait_for_function('walk.ambient.enabled && walk.ambient.ctx?.state==="running"')
    page.keyboard.down('d')
    page.wait_for_function('walk.ambient.steps>0')
    page.keyboard.up('d')
    page.wait_for_function('!walk.fast')
    page.keyboard.press('KeyL')
    page.keyboard.press('KeyF')
    page.wait_for_function('walk.p.alt>60 && !walk.fast')
    screen(page, 'flight')
    steps=page.evaluate('walk.ambient.steps')
    page.keyboard.down('w')
    page.wait_for_timeout(320)
    page.keyboard.up('w')
    assert page.evaluate('walk.ambient.steps') == steps
    page.keyboard.press('KeyF')
    page.wait_for_function('!walk.p.alt && !walk.fast')
    with page.expect_download() as ev:
        page.keyboard.press('KeyK')
    data = ev.value.path().read_bytes()
    assert data.startswith(b'\xff\xd8\xff') and len(data) > 40000
    page.click('#options')
    page.locator('#quality button').nth(0).click()
    page.wait_for_function('walk.g.qualityIndex===0 && !walk.busy || !document.querySelector("#recover").hidden')
    assert page.is_hidden('#recover')
    assert page.evaluate('walk.g.renderer.getContext().getError()') == 0
    assert page.evaluate('walk.g.small && walk.g.uniforms.rooms.value.image.width===512')
    assert page.evaluate('walk.g.uniforms.mirrorOn.value === 1')
    page.click('#open-map')
    page.locator('.result').first.click()
    page.click('#visit')
    page.wait_for_function('!walk.busy && !walk.paused && walk.p.z<30')
    assert page.evaluate('walk.g.uniforms.mirrorOn.value === 0')
    page.keyboard.press('KeyI')
    assert 'Ленина, 21' in page.inner_text('#house')
    page.keyboard.press('Escape')
    assert page.is_hidden('#house')
    print('Light, sound, flight, photo, quality settings and water reflections passed')


def touch(cdp, action, pts):
    points = [dict(x=x, y=y, id=i+1, radiusX=5, radiusY=5) for i,(x,y) in enumerate(pts)]
    cdp.send('Input.dispatchTouchEvent', dict(type='touch'+action, touchPoints=points))


def mobile(page):
    cdp = page.context.new_cdp_session(page)
    screen(page, 'touch')
    page.touchscreen.tap(196, 426)
    page.wait_for_selector('#house')
    assert 'Ленина, 21' in page.inner_text('#house')
    screen(page, 'touch-house')
    page.tap('#leave-house')
    stick = page.locator('#stick').bounding_box()
    x, y = stick['x'] + stick['width']/2, stick['y'] + stick['height']/2
    z0, a0 = page.evaluate('[walk.p.z,walk.p.yaw]')
    touch(cdp, 'Start', [(x,y)])
    touch(cdp, 'Move', [(x,y-42)])
    page.wait_for_function('z=>Math.abs(walk.p.z-z)>1', arg=z0)
    touch(cdp, 'Start', [(x,y-42),(277,402)])
    touch(cdp, 'Move', [(x,y-42),(181,402)])
    touch(cdp, 'End', [])
    page.wait_for_function('a=>Math.abs(walk.p.yaw-a)>.1 && !walk.controller.joy.z && !walk.fast', arg=a0)
    page.tap('#open-map')
    page.locator('.result').first.tap()
    page.tap('#co-located summary')
    screen(page, 'touch-directory')
    page.locator('#co-located button', has_text='МЕТОД').tap()
    assert page.inner_text('#selection h3') == 'МЕТОД'
    page.tap('#target')
    page.wait_for_function('!!walk.guide.route')
    page.tap('#follow')
    page.wait_for_function('!!walk.controller.stroll')
    page.wait_for_timeout(350)
    page.tap('#follow')
    page.wait_for_function('!walk.controller.stroll')
    screen(page, 'touch-route')
    page.set_viewport_size(dict(width=844, height=390))
    page.tap('#open-map')
    page.locator('.result').nth(2).tap()
    page.tap('#visit')
    page.wait_for_function('!walk.busy && walk.p.z>1500')
    screen(page, 'touch-rotated')
    print('Touch joystick, simultaneous view control, portrait map and landscape passed')


def fallback(page):
    assert page.evaluate('!walk.g && walk.ui.mode==="map"')
    search(page, 'Ленина, 21')
    assert page.locator('#target').count() == 0
    screen(page, 'fallback')
    if not args.panorama:
        page.context.set_offline(True)
    page.click('#visit')
    page.wait_for_selector('#photo-world')
    if args.panorama:
        url = page.locator('#pano-frame iframe').get_attribute('src')
        assert url.startswith('https://yandex.ru/map-widget/') and 'panorama' in url
        page.wait_for_timeout(6500)
        screen(page, 'panorama')
    else:
        assert 'интернет' in page.inner_text('#pano-frame')
    page.click('#pano-back')
    page.wait_for_function('walk.ui.mode==="map"')
    print('Map fallback and panorama panel passed')


def msaa(page):
    assert page.evaluate('!walk.cpu && walk.g.lens.rt.samples>=2')
    for q in (1, 2, 0):
        if q != 1:
            page.evaluate('q=>walk.changeQuality(q)', q)
            page.wait_for_function('!walk.busy')
        assert page.evaluate('walk.g.renderer.getContext().getError()') == 0
        screen(page, 'graphics-'+str(q))
    page.evaluate('''() => {
        for(let i=0;i<18;i++)walk.motionQuality.sample(102)
        walk.fast=true
        walk.draw(performance.now(),.02,true)
    }''')
    assert page.evaluate('walk.motionQuality.level===2 && walk.g.quick && walk.g.renderer.getContext().getError()===0')
    screen(page, 'adaptive')
    print('Multisampling, adaptive motion, shadows, depth post-processing and quality changes passed')


def check(browser, mode):
    is_touch = mode == 'mobile'
    viewport = dict(width=393, height=852) if is_touch else dict(width=1152, height=720)
    page = browser.new_page(viewport=viewport, has_touch=is_touch, is_mobile=is_touch, locale='ru-RU')
    page.set_default_timeout(90000)
    errors, requests = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text[:600]) if 'THREE.WebGLProgram: Shader Error' in m.text else None)
    if mode == 'map':
        page.add_init_script('''const old=HTMLCanvasElement.prototype.getContext
        HTMLCanvasElement.prototype.getContext=function(k,...params){
          return k==="webgl2"?null:old.call(this,k,...params)
        }''')
    if mode == 'msaa':
        # Exercise the multisampling path in the software test renderer, too.
        page.add_init_script('''const ext=WebGL2RenderingContext.prototype.getExtension
        WebGL2RenderingContext.prototype.getExtension=function(k){
          return k==="WEBGL_debug_renderer_info"?null:ext.call(this,k)
        }''')
    target = args.url + ('?still' if mode=='msaa' else '?qa')
    if args.single:
        def serve(route):
            if route.request.url == target:
                route.fulfill(path=args.single.resolve(), content_type='text/html; charset=utf-8')
            elif route.request.url.startswith(('http:', 'https:')):
                requests.append(route.request.url)
                route.abort()
            else:
                route.continue_()
        page.route('**/*', serve)
    print('Testing', mode)
    try:
        page.goto(target, wait_until='domcontentloaded')
        if args.single:
            page.context.set_offline(True)
        page.wait_for_function('!!window.walk && !walk.busy || !document.querySelector("#recover").hidden')
        assert page.is_hidden('#recover')
        {'desktop':desktop, 'mobile':mobile, 'map':fallback, 'msaa':msaa}[mode](page)
        assert not errors, errors[:2]
        assert not requests, requests[:2]
    except Exception:
        print('Errors', errors[:2], 'unexpected requests', requests[:2])
        screen(page, 'failure-'+mode)
        raise
    finally:
        page.context.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        if args.engine=='webkit':
            if 'mobile' in (args.mode or []):
                parser.error('The multi-touch test requires Chromium')
            browser=pw.webkit.launch(executable_path=os.getenv('WEBKIT_BIN'))
            modes=['desktop','map']
        else:
            browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN') or shutil.which('chromium'),
                args=['--enable-unsafe-swiftshader','--use-angle=swiftshader','--enable-webgl','--disable-dev-shm-usage'])
            modes=['desktop','mobile','map','msaa']
        for mode in args.mode or modes:
            check(browser, mode)
        browser.close()
