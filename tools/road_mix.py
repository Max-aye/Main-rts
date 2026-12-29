"""CC0 grain and surface normals for aged pavement, patches and shoulders."""
from pathlib import Path
import detail

if __name__=='__main__':
    refs=Path('public/licences/polyhaven.txt')
    lines=refs.read_text().splitlines()
    for slot,name in [(71,'tarred_gravel'),(73,'bicolour_gravel')]:
        detail.additional.append(name)
        detail.bundle((slot,len(detail.tiles)+len(detail.additional)-1))
        link='https://polyhaven.com/a/'+name
        if link not in lines:lines.append(link)
    refs.write_text('\n'.join(lines)+'\n')
