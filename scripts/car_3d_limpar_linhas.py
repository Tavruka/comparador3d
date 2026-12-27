"""python scripts/car_3d_limpar_linhas.py linhas.webp saida.webp  -> tira os pontos soltos da textura de linhas"""
import sys,numpy as np
from scipy import ndimage as nd
from PIL import Image
MIN_PIXEIS=60     # manchas mais pequenas do que isto sao pontos
MIN_COMPRIMENTO=14  # ... ou curtas demais para serem uma linha
a=np.asarray(Image.open(sys.argv[1]).convert('L'),np.float32)/255
m=a>.12
lab,n=nd.label(m,structure=np.ones((3,3)))
size=np.bincount(lab.ravel(),minlength=n+1)
longo=np.array([0]+[max(s[0].stop-s[0].start,s[1].stop-s[1].start) for s in nd.find_objects(lab)])
keep=(size>=MIN_PIXEIS)&(longo>=MIN_COMPRIMENTO);keep[0]=False
# conserva o esbatido a volta das linhas que ficam; apaga o resto
mask=nd.binary_dilation(keep[lab],iterations=2)
out=np.where(mask,a,0)
out=np.clip((out-.06)/.94,0,1)
Image.fromarray((out*255).round().astype(np.uint8),'L').save(sys.argv[2],quality=90,method=6)
print(f'manchas: {n} -> {int(keep.sum())}')
