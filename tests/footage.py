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
 # Original synthetic camera test card with silent audio. No external inputs.
 src=Path(tmp)/'footage.mp4'
 subprocess.run(['ffmpeg','-loglevel','error','-f','lavfi','-i','testsrc2=size=480x270:rate=24:duration=2','-f','lavfi','-i','anullsrc=r=44100:cl=stereo','-t','2','-vcodec','libx264','-pix_fmt','yuv420p','-acodec','aac',str(src)],check=True)
 p.locator('.launch button').nth(1).click()
 click('Create project')
 upload('Import media',src)
 click('footage.mp4')
 click('Detach audio')
 expect(p.locator('.tracks button')).to_have_count(2)
 clip=p.locator('.tracks button').first
 clip.click()
 handle=clip.locator('.trim.finish').bounding_box()
 x=handle['x']+3
 y=handle['y']+14
 p.mouse.move(x,y)
 p.mouse.down()
 p.mouse.move(x-31,y,steps=3)
 p.mouse.up()
 assert abs(float(p.get_by_label('Length (s)').input_value())-1.5)<.05
 click('Motion')
 p.get_by_label('Style',exact=True).select_option('Iris')
 click('Effects')
 click('Cinema')
 p.get_by_label('Mask',exact=True).select_option('Circle')
 p.locator('.tracks').click(position={'x':45,'y':10})
 click('Split')
 expect(p.locator('.tracks button')).to_have_count(3)
 click('Export')
 p.get_by_label('Width').fill('480')
 p.get_by_label('Height',exact=True).fill('270')
 out=save('Render MP4','edited.mp4')
 info=subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=codec_type,width,height,duration','-of','csv',str(out)]).decode()
 print(info)
 assert 'video,480,270' in info and 'audio' in info
 assert not errors
 print('H.264/AAC import, detach, drag trim, transition, split and re-export passed')
 # Insert a two-second hold inside the first segment, then verify the export.
 p.locator('.tracks button').first.click()
 click('Freeze frame')
 expect(p.locator('.tracks button')).to_have_count(5)
 assert float(p.get_by_label('Length (s)').input_value())==2
 p.locator('.clipcrop summary').click()
 p.get_by_role('slider',name='Crop Left',exact=True).press('ArrowRight')
 click('Export')
 hold=save('Render MP4','hold.mp4')
 def pixels(t):
    return subprocess.check_output(['ffmpeg','-loglevel','error','-ss',t,'-i',str(hold),'-frames:v','1','-f','rawvideo','-pix_fmt','rgb24','-'])
 a,b=pixels('0.8'),pixels('1.8')
 assert len(a)==480*270*3 and sum(abs(i-j) for i,j in zip(a,b))/len(a)<2
 assert not errors
 print('Freeze frame and clip edge crop passed')
