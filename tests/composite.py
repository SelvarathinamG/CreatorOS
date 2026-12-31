from playwright.sync_api import sync_playwright,expect
import tempfile,shutil,subprocess
from pathlib import Path
with sync_playwright() as pw, tempfile.TemporaryDirectory() as tmp:
 b=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1440,'height':960},offline=True)
 p.set_default_timeout(18000)
 errors=[]
 p.on('pageerror',lambda e:(errors.append(e),print(e,e.stack)))
 p.on('console',lambda m:print(m.type,m.text[:180]) if m.type=='error' else None)
 p.route("http://localhost/**",lambda r:r.fulfill(path='dist/index.html'))
 p.goto("http://localhost/")
 def btn(s):return p.get_by_role('button',name=s,exact=True).first
 def click(s):btn(s).click()
 def tab(m):p.get_by_label("Switch studio").select_option(str(m))
 def save(s,name):
    with p.expect_download(timeout=75000) as evt:click(s)
    path=Path(tmp)/name
    evt.value.save_as(path)
    assert path.stat().st_size>100
    return path
 def upload(s,path):
    with p.expect_file_chooser() as fc:click(s)
    fc.value.set_files(path)
 from PIL import Image
 import io
 def slider(name,value):
    s=p.get_by_role('slider',name=name,exact=True)
    s.evaluate("""(el,n)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,n);el.dispatchEvent(new Event('input',{bubbles:true}))}""",value)
 def export(name):
    click('Export')
    return Image.open(save('PNG',name)).convert('RGBA')
 def canvas():return p.locator('.stage canvas')
 def create(i):
    p.locator('.launch button').nth(i).click()
    click("Create project")
 create(2)
 import os
 fixture=Path(tmp)/'panel.png'
 im=Image.new('RGB',(480,270),(20,50,85))
 im.save(fixture)
 upload('Import media',fixture)
 click('panel.png')
 click('Cutout & masks')
 src=p.locator('canvas.refine')
 src.click()
 assert export('erase.png').getpixel((240,135))[3]==0
 click('Restore on source')
 src.click()
 assert export('restore.png').getpixel((240,135))[3]==255
 click('Reset cutout')
 click('FX library')
 expect(p.locator('.fxgrid button')).to_have_count(30)
 click('Add Negative')
 click('Selective area')
 out=export('partial.png')
 assert out.getpixel((240,135))[0]>160 and out.getpixel((10,10))[0]==20
 click('Add Mosaic')
 click('Move Mosaic up')
 click('Disable Mosaic')
 click('Save FX preset')
 p.get_by_label('Preset name').fill('Ink drop')
 click('Save preset')
 p.screenshot(path='/tmp/fx12.png')
 click('Bypass stack')
 assert export('bypass.png').getpixel((240,135))[0]==20
 click('Clear stack')
 click('Ink drop · 2')
 assert export('saved.png').getpixel((240,135))[0]>160
 print('Brush, restore, selective area, effect stack, bypass and saved preset passed')
 portrait=os.environ.get('TEST_PORTRAIT')
 if portrait:
    click('Tools')
    upload('Import media',portrait)
    click(Path(portrait).name)
    click('Cutout & masks')
    click('Auto cutout · People')
    expect(p.locator('.end [role=status]')).to_have_count(0,timeout=15000)
    from PIL import ImageChops
    before=export('person.png')
    click('Invert subject')
    after=export('inverted.png')
    assert ImageChops.difference(before.convert('RGB'),after.convert('RGB')).getbbox()
    click('Invert subject')
    print('Local person model loaded')
 tab(1)
 def footage(name,pattern):
    path=Path(tmp)/name
    subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i',pattern,'-vcodec','libx264','-pix_fmt','yuv420p',str(path)],check=True)
    upload('Import media',path)
 footage('main.mp4','color=c=red:s=480x270:r=24:d=1')
 footage('top.mp4','color=c=lime:s=480x270:r=24:d=1,drawbox=x=180:y=0:w=120:h=270:color=blue:t=fill')
 click('main.mp4')
 click('Add overlay')
 click('top.mp4')
 click('Full')
 click('Cutout & masks')
 click('Chroma key')
 src.click(position={'x':20,'y':20})
 click('FX')
 click('Add Negative')
 slider('Negative mix',100)
 p.locator('.fxcard summary').click()
 slider('FX in',.5)
 p.screenshot(path='/tmp/overlay12.png')
 click('Export')
 p.get_by_label('Width').fill('480')
 p.get_by_label('Height').fill('270')
 movie=save('Render MP4','out.mp4')
 def frame(t,movie=movie):
    return Image.open(io.BytesIO(subprocess.check_output(['ffmpeg','-loglevel','error','-ss',t,'-i',str(movie),'-frames:v','1','-f','image2pipe','-vcodec','png','-'])))
 early=frame('0.25')
 late=frame('0.75')
 print('Frame samples',early.getpixel((24,100)),early.getpixel((240,100)),late.getpixel((240,100)))
 assert early.getpixel((24,100))[0]>200 and early.getpixel((240,100))[2]>200
 assert late.getpixel((24,100))[0]>200 and late.getpixel((240,100))[1]>200
 print('Video-on-video, eyedropper key and timed effect in MP4 passed')
 click('Clip')
 click('Circle')
 p.screenshot(path='/tmp/layout12.png')
 box=canvas().bounding_box()
 x=box['x']+box['width']*.76
 y=box['y']+box['height']*.73
 p.mouse.move(x,y)
 p.mouse.down()
 p.mouse.move(x-box['width']*.12,y,steps=3)
 p.mouse.up()
 click('Motion')
 assert abs(float(p.get_by_role('slider',name='Horizontal').input_value())-64)<1
 click('Add overlay')
 click('panel.png')
 expect(p.locator('.tracks button')).to_have_count(3)
 expect(p.get_by_text('Overlay 2',exact=True).first).to_be_attached()
 print('Stage drag and assigning second overlay passed')
 assert not errors
