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
 fixture=Path(tmp)/'test-pattern.png'
 im=Image.new('RGB',(480,270),'white')
 im.paste((0,150,120),(180,0,300,270))
 im.save(fixture)
 upload('Import media',fixture)
 click('test-pattern.png')
 click('Remove region')
 canvas().click(position={'x':80,'y':60})
 img=export('knockout.png')
 assert img.getpixel((10,10))[3]==0 and img.getpixel((450,10))[3]==255
 click('Restore regions')
 click('Clone stamp')
 box=canvas().bounding_box()
 canvas().click(position={'x':box['width']*.5,'y':box['height']*.5})
 canvas().click(position={'x':box['width']*.25,'y':box['height']*.5})
 painted=export('cloned.png')
 print("Clone pixel",painted.getpixel((120,135)))
 assert painted.getpixel((120,135))[1]<190
 click('Clear strokes')
 click('Color')
 click('Noir')
 slider('temperature',60)
 p.locator('.curve').click(position={'x':100,'y':45})
 p.screenshot(path='/tmp/check-color.png')
 adjusted=export('grade.png')
 assert adjusted.getpixel((240,100))!=img.getpixel((240,100))
 print('Wand, curve and grade exports passed')
 tab(3)
 click('rect')
 click('Style')
 p.get_by_label('Fill',exact=True).select_option('Linear gradient')
 slider('Corner radius',30)
 click('Add shadow')
 gradient=export('grad.png')
 assert gradient.getpixel((355,200))!=gradient.getpixel((750,390))
 click('Lock layer')
 expect(btn('Unlock layer')).to_be_visible()
 click('Unlock layer')
 click('Layer')
 click('Center horizontally')
 p.screenshot(path='/tmp/check-design.png')
 click('Layer')
 handle=canvas().bounding_box()
 px=handle['x']+handle['width']*.7
 py=handle['y']+handle['height']*.65
 p.mouse.move(px,py)
 p.mouse.down()
 p.mouse.move(px+50,py+30,steps=4)
 p.mouse.up()
 assert float(p.get_by_label('W',exact=True).input_value())>512
 print('Shape, gradient and layer checks passed')
 tab(1)
 click('test-pattern.png')
 p.get_by_label('Length (s)').fill('1')
 click('Motion')
 click('Add keyframe')
 p.locator('.tracks').click(position={'x':53,'y':10})
 slider('Horizontal',85)
 expect(p.locator('.keymark')).to_have_count(2)
 click('Effects')
 click('Chroma key')
 p.get_by_label('Key color').evaluate("""el=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(el,'#ffffff');el.dispatchEvent(new Event('input',{bubbles:true}))}""")
 click('Export')
 p.get_by_label('Frame rate').select_option('30')
 p.get_by_label('Width').fill('480')
 p.get_by_label('Height').fill('270')
 video=save('Render MP4','motion.mp4')
 info=subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=r_frame_rate','-of','csv',str(video)])
 assert b'30/1' in info
 def pixel(t,x):
    frame=subprocess.check_output(['ffmpeg','-loglevel','error','-ss',t,'-i',str(video),'-frames:v','1','-f','image2pipe','-vcodec','png','-'])
    return Image.open(io.BytesIO(frame)).getpixel((x,100))
 assert max(pixel('0.1',30))<18
 assert pixel('0',240)[1]>100
 assert pixel('0.9',240)[1]<18
 assert pixel('0.9',395)[1]>100
 print('Chroma key, interpolated position and 30 fps MP4 passed')
 srt=Path(tmp)/'titles.srt'
 srt.write_text('1\n00:00:00,100 --> 00:00:00,900\nHello world from CreatorOS • ஒரு சோதனை\n\n2\n00:00:01,500 --> 00:00:02,000\nGoodbye!\n')
 upload('Import SRT',srt)
 expect(p.locator('.tracks button')).to_have_count(3)
 result=save('Save SRT','out.srt').read_text()
 assert 'ஒரு சோதனை' in result
 click('Duplicate')
 expect(p.locator('.tracks button')).to_have_count(4)
 assert not errors
 print('Caption roundtrip and duplicate passed')
