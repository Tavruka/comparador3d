# Diagnóstico RDW (variantes)

Gerado: 2026-12-29T12:16:22.505Z

## Resumo

- Total: 153
- confirmado: 14
- ambiguo: 39
- sem_registo: 2
- conflito: 98

## Casos ambíguos / conflito / sem registo

### bmw-ix2 — BMW IX2 [ambiguo]

- Catálogo: 204 cv, EV, dims {"lengthMm":4554,"widthMm":1845,"heightMm":1560,"wheelbaseMm":2692}
- Motivo: 2 famílias compatíveis (2 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%IX2%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2325 linhas, 4 grupos)
  - ✅ IX2 EDRIVE20 | variant=51GM ta=e1*2018/858*00371*02 | 4550x1850x1560 wb=2690 | 150kW/203.9cv cont=68kW | fuel=[Elektriciteit] | compatível
  - ✅ IX2 EDRIVE20 | variant=71GN ta=e1*2018/858*00371*06 | 4550x1850x1560 wb=2690 | 150kW/203.9cv cont=68kW | fuel=[Elektriciteit] | compatível

### bmw-ix1 — BMW IX1 [ambiguo]

- Catálogo: 204 cv, EV, dims {"lengthMm":4500,"widthMm":1845,"heightMm":1616,"wheelbaseMm":2692}
- Motivo: 2 famílias compatíveis (2 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%IX1%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 5 grupos)
  - ✅ IX1 EDRIVE20 | variant=71EG ta=e1*2018/858*00153*06 | 4500x1850x1620 wb=2690 | 150kW/203.9cv cont=68kW | fuel=[Elektriciteit] | compatível
  - ✅ IX1 EDRIVE20 | variant=11HM ta=e1*2018/858*00153*10 | 4500x1850x1620 wb=2690 | 150kW/203.9cv cont=68kW | fuel=[Elektriciteit] | compatível

### bmw-i7 — BMW I7 60 XDRIVE [ambiguo]

- Catálogo: 544 cv, EV, dims {"lengthMm":5395,"widthMm":1950,"heightMm":1558,"wheelbaseMm":3215}
- Motivo: 2 famílias compatíveis (2 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%I7%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (620 linhas, 7 grupos)
  - ✅ I7 XDRIVE60 | variant=51EJ ta=e1*2018/858*00154*02 | 5390x1950x1540 wb=3220 | 400kW/543.8cv cont=135kW | fuel=[Elektriciteit] | compatível
  - ✅ I7 60 XDRIVE | variant=71HY ta=e1*2018/858*00154*12 | 5400x1950x1560 wb=3220 | 400kW/543.8cv cont=172kW | fuel=[Elektriciteit] | compatível

### bmw-i5 — BMW I5 [ambiguo]

- Catálogo: 340 cv, EV, dims {"lengthMm":5060,"widthMm":1900,"heightMm":1515,"wheelbaseMm":2995}
- Motivo: 5 famílias compatíveis (6 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%I5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (4215 linhas, 14 grupos)
  - ✅ I5 EDRIVE40 | variant=31FK ta=e1*2018/858*00317*00 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | compatível
  - ✅ I5 EDRIVE40 | variant=11HH ta=e1*2018/858*00317*03 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | compatível
  - ✅ I5 EDRIVE40 | variant=61HG ta=e1*2018/858*00317*07 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | compatível
  - ✅ I5 EDRIVE40 | variant=71HH ta=e1*2018/858*00317*08 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | compatível
  - ✅ I5 EDRIVE40 | variant=71HH ta=e1*2018/858*00317*05 | 5060x1900x1510 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | compatível
  - ✅ I5 EDRIVE40 | variant=? ta=? | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | compatível

### toyota-yaris — TOYOTA YARIS [ambiguo]

- Catálogo: 116 cv, HEV, dims {"lengthMm":3940,"widthMm":1745,"heightMm":1500,"wheelbaseMm":2560}
- Motivo: 78 famílias compatíveis (90 grupos); falta evidência para escolher variante única
- Query: `merk='TOYOTA' AND handelsbenaming like '%YARIS%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 130 grupos)
  - ✅ TOYOTA YARIS | variant=MXPH11(H) ta=e6*2007/46*0437*04 | 3940x1750x1500 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA YARIS | variant=MXPH11(H) ta=e6*2007/46*0437*01 | 3940x1750x1500 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS | variant=MXPH11(H) ta=e6*2007/46*0437*08 | 3940x1750x1500 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS | variant=MXPH11(H) ta=e6*2007/46*0437*00 | 3940x1750x1500 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS | variant=MXPH11(H) ta=e6*2007/46*0437*09 | 3940x1750x1500 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS | variant=MXPH11(H) ta=e6*2007/46*0437*02 | 3940x1750x1500 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA YARIS | variant=MXPH11(H) ta=e6*2007/46*0437*07 | 3940x1750x1500 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS | variant=NSP13(MH) ta=e11*2007/46*0152*08 | 3950x1700x1510 wb=2510 | 73kW/99.3cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ TOYOTA YARIS | variant=MXPH11(H) ta=e6*2007/46*0437*06 | 3940x1750x1500 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA YARIS | variant=NSP13(MH) ta=e11*2007/46*0152*10 | 3950x1700x1510 wb=2510 | 82kW/111.5cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ TOYOTA YARIS | variant=KSP13(MH) ta=e11*2007/46*0152*10 | 3950x1700x1510 wb=2510 | 51kW/69.3cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ TOYOTA YARIS | variant=MXPH11(H) ta=e6*2007/46*0437*10 | 3960x1750x1500 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível

### toyota-c-hr — TOYOTA C-HR [ambiguo]

- Catálogo: 140 cv, HEV, dims {"lengthMm":4362,"widthMm":1832,"heightMm":1558,"wheelbaseMm":2640}
- Motivo: 31 famílias compatíveis (33 grupos); falta evidência para escolher variante única
- Query: `merk='TOYOTA' AND handelsbenaming like '%C%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 307 grupos)
  - ✅ TOYOTA C-HR | variant=ZYX10(H) ta=e11*2007/46*3641*00 | 4360x1800x1560 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA C-HR | variant=XEKM10(W) ta=e6*2018/858*00384*00 | 4530x1870x1600 wb=2750 | 167kW/227.1cv cont=64kW | fuel=[Elektriciteit] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ TOYOTA C-HR | variant=ZYX20(H) ta=e6*2018/858*00294*01 | 4360x1830x1560 wb=2640 | 72kW/97.9cv cont=49kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA C-HR | variant=ZYX10(H) ta=e11*2007/46*3641*01 | 4360x1800x1560 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA C-HR | variant=ZYX11(H) ta=e6*2007/46*0338*07 | 4390x1800x1560 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA C-HR | variant=MAXH10(H) ta=e6*2007/46*0338*02 | 4400x1800x1560 wb=2640 | 112kW/152.3cv cont=48kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA C-HR | variant=MAXH21(H) ta=e6*2018/858*00294*01 | 4360x1830x1560 wb=2640 | 120kW/163.2cv cont=67kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA C-HR | variant=ZYX11(H) ta=e6*2007/46*0338*04 | 4390x1800x1560 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA C-HR | variant=ZYX11(H) ta=e6*2007/46*0338*02 | 4390x1800x1560 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA C-HR | variant=MAXH10(H) ta=e6*2007/46*0338*04 | 4400x1800x1560 wb=2640 | 112kW/152.3cv cont=48kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA C-HR | variant=ZYX10(H) ta=e6*2007/46*0338*01 | 4360x1800x1560 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA C-HR | variant=NGX10(H) ta=e11*2007/46*3641*00 | 4360x1800x1570 wb=2640 | 85kW/115.6cv cont=?kW | fuel=[Benzine] | compatível

### cupra-born — CUPRA BORN [ambiguo]

- Catálogo: 231 cv, EV, dims {"lengthMm":4336,"widthMm":1809,"heightMm":1543,"wheelbaseMm":2771}
- Motivo: 8 famílias compatíveis (8 grupos); falta evidência para escolher variante única
- Query: `merk='CUPRA' AND handelsbenaming like '%BORN%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 14 grupos)
  - ✅ BORN 170 KW 60/63 KWH | variant=BEDCCD8SX2 ta=e9*2018/858*04001*15 | 4320x1810x1540 wb=2770 | 170kW/231.1cv cont=70kW | fuel=[Elektriciteit] | compatível
  - ✅ BORN 170 KW 58/62 KWH | variant=BECWBD8SX2 ta=e9*2018/858*04001*11 | 4320x1810x1540 wb=2770 | 170kW/231.1cv cont=70kW | fuel=[Elektriciteit] | compatível
  - ✅ BORN 170 KW 77/82 KWH | variant=BECWAD8SX2 ta=e9*2018/858*04001*09 | 4320x1810x1540 wb=2770 | 170kW/231.1cv cont=70kW | fuel=[Elektriciteit] | compatível
  - ✅ BORN 170 KW 79/84 KWH | variant=BEDCAD8SX2 ta=e9*2018/858*04001*17 | 4320x1810x1540 wb=2770 | 170kW/231.1cv cont=70kW | fuel=[Elektriciteit] | compatível
  - ✅ BORN 170 KW 77/82 KWH | variant=BEDCAD8SX2 ta=e9*2018/858*04001*16 | 4320x1810x1540 wb=2770 | 170kW/231.1cv cont=70kW | fuel=[Elektriciteit] | compatível
  - ✅ BORN 170 KW 79/84 KWH | variant=BEEJAD8SX2 ta=e9*2018/858*04001*20 | 4340x1810x1540 wb=2770 | 170kW/231.1cv cont=70kW | fuel=[Elektriciteit] | compatível
  - ✅ BORN 170 KW 60/63 KWH | variant=? ta=? | 4320x1810x1540 wb=2770 | 170kW/231.1cv cont=70kW | fuel=[Elektriciteit] | compatível
  - ✅ BORN 170 KW 77/82 KWH | variant=? ta=? | 4320x1810x1540 wb=2770 | 170kW/231.1cv cont=70kW | fuel=[Elektriciteit] | compatível

### cupra-formentor — CUPRA FORMENTOR [ambiguo]

- Catálogo: 204 cv, PHEV, dims {"lengthMm":4451,"widthMm":1839,"heightMm":1537,"wheelbaseMm":2679}
- Motivo: 48 famílias compatíveis (48 grupos); falta evidência para escolher variante única
- Query: `merk='CUPRA' AND handelsbenaming like '%FORMENTOR%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 129 grupos)
  - ✅ FORMENTOR E-HYBRID | variant=CXDGEAX0 ta=e9*2007/46*4008*18 | 4450x1840x1530 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ FORMENTOR E-HYBRID | variant=CXDGEAX0 ta=e9*2007/46*4008*05 | 4450x1840x1530 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ FORMENTOR E-HYBRID | variant=CXDGEAX0 ta=e9*2007/46*4008*11 | 4450x1840x1530 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ FORMENTOR E-HYBRID | variant=CXDGEAX0 ta=e9*2007/46*4008*10 | 4450x1840x1530 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ FORMENTOR E-HYBRID | variant=CXDGEAX0 ta=e9*2007/46*4008*19 | 4450x1840x1530 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ FORMENTOR E-HYBRID | variant=CXDGEAX0 ta=e9*2007/46*4008*14 | 4450x1840x1530 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ FORMENTOR E-HYBRID | variant=CXDUCAX0 ta=e9*2007/46*4008*24 | 4450x1840x1540 wb=2680 | 130kW/176.8cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ FORMENTOR | variant=CXDGEAX0 ta=e9*2007/46*4008*03 | 4450x1840x1530 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ FORMENTOR E-HYBRID | variant=CXDGEAX0 ta=e9*2007/46*4008*13 | 4450x1840x1530 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ FORMENTOR E-HYBRID | variant=CXDGEAX0 ta=e9*2007/46*4008*17 | 4450x1840x1530 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ FORMENTOR E-HYBRID | variant=CXDUCBX0 ta=e9*2007/46*4008*25 | 4450x1840x1540 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ FORMENTOR E-HYBRID | variant=CXDUCBX0 ta=e9*2007/46*4008*30 | 4450x1840x1540 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível

### lexus-es — LEXUS ES [conflito]

- Catálogo: 224 cv, EV, dims {"lengthMm":5145,"widthMm":1920,"heightMm":1560,"wheelbaseMm":2950}
- Motivo: existem 14 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='LEXUS' AND handelsbenaming like '%ES%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (807 linhas, 14 grupos)
  - ❌ LEXUS ES300H | variant=AXZH10(E) ta=e6*2007/46*0250*03 | 4980x1870x1450 wb=2870 | 131kW/178.1cv cont=48kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="ES" rdw="ES300H"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=224cv rdw=178.1cv (131kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LEXUS ES300H | variant=AXZH10(E) ta=e6*2007/46*0250*06 | 4980x1870x1450 wb=2870 | 131kW/178.1cv cont=48kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="ES" rdw="ES300H"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=224cv rdw=178.1cv (131kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LEXUS ES300H | variant=AXZH10(E) ta=e6*2007/46*0250*00 | 4980x1870x1450 wb=2870 | 131kW/178.1cv cont=48kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="ES" rdw="ES300H"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=224cv rdw=178.1cv (131kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LEXUS ES300H | variant=AXZH10(E) ta=e6*2007/46*0250*02 | 4980x1870x1450 wb=2870 | 131kW/178.1cv cont=48kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="ES" rdw="ES300H"; motorização incompatível: catálogo=EV rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=224cv rdw=178.1cv (131kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LEXUS ES300H | variant=AXZH10(E) ta=e6*2007/46*0250*08 | 4980x1870x1450 wb=2870 | 131kW/178.1cv cont=48kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="ES" rdw="ES300H"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=224cv rdw=178.1cv (131kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LEXUS ES300H | variant=AXZH10(E) ta=e6*2007/46*0250*01 | 4980x1870x1450 wb=2870 | 131kW/178.1cv cont=48kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="ES" rdw="ES300H"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=224cv rdw=178.1cv (131kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LEXUS ES300H | variant=AXZH10(E) ta=e6*2007/46*0250*04 | 4980x1870x1450 wb=2870 | 131kW/178.1cv cont=48kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="ES" rdw="ES300H"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=224cv rdw=178.1cv (131kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LEXUS ES350E | variant=XXZM21(E) ta=e5*2018/858*00527*00 | 5150x1920x1560 wb=2950 | 167kW/227.1cv cont=64kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="ES" rdw="ES350E"; potência incompatível: catálogo=224cv rdw=227.1cv (167kW máx)
  - ❌ LEXUS ES300H | variant=AXZH10(E) ta=e6*2007/46*0250*07 | 4980x1870x1450 wb=2870 | 131kW/178.1cv cont=48kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="ES" rdw="ES300H"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=224cv rdw=178.1cv (131kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LEXUS ES300H | variant=AXZH10(E) ta=e6*2007/46*0250*05 | 4980x1870x1450 wb=2870 | 131kW/178.1cv cont=48kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="ES" rdw="ES300H"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=224cv rdw=178.1cv (131kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LEXUS ES300H | variant=AXZH21(E) ta=e5*2018/858*00527*01 | 5150x1920x1560 wb=2950 | 109.6kW/149cv cont=40kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="ES" rdw="ES300H"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=224cv rdw=149.0cv (109.6kW máx)
  - ❌ LEXUS ES300H | variant=AXZH26(E) ta=e5*2018/858*00527*01 | 5150x1920x1560 wb=2950 | 150.3kW/204.4cv cont=51kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="ES" rdw="ES300H"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=224cv rdw=204.4cv (150.3kW máx)

### xpeng-g6 — XPENG G6 [conflito]

- Catálogo: 487 cv, EV, dims {"lengthMm":4758,"widthMm":1920,"heightMm":1650,"wheelbaseMm":2890}
- Motivo: existem 5 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='XPENG' AND handelsbenaming like '%G6%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2440 linhas, 5 grupos)
  - ❌ G6 | variant=A0A0 ta=e4*2018/858*00205*04 | 4760x1920x1650 wb=2890 | 218kW/296.4cv cont=110kW | fuel=[Elektriciteit] | potência incompatível: catálogo=487cv rdw=296.4cv (218kW máx)
  - ❌ G6 | variant=A0A0 ta=e4*2018/858*00205*00 | 4750x1920x1650 wb=2890 | 210kW/285.5cv cont=110kW | fuel=[Elektriciteit] | potência incompatível: catálogo=487cv rdw=285.5cv (210kW máx)
  - ❌ G6 | variant=A0B0 ta=e4*2018/858*00205*03 | 4760x1920x1650 wb=2890 | 140kW/190.3cv cont=50kW | fuel=[Elektriciteit] | potência incompatível: catálogo=487cv rdw=190.3cv (140kW máx)
  - ❌ G6 | variant=A0B0 ta=e4*2018/858*00205*01 | 4750x1920x1650 wb=2890 | 140kW/190.3cv cont=50kW | fuel=[Elektriciteit] | potência incompatível: catálogo=487cv rdw=190.3cv (140kW máx)
  - ❌ G6 | variant=E1L ta=e5*2018/858*00201*00 | 4750x1920x1650 wb=2890 | 190kW/258.3cv cont=110kW | fuel=[Elektriciteit] | potência incompatível: catálogo=487cv rdw=258.3cv (190kW máx)

### xpeng-g9 — XPENG G9 [conflito]

- Catálogo: 575 cv, EV, dims {"lengthMm":4891,"widthMm":1937,"heightMm":1680,"wheelbaseMm":2998}
- Motivo: existem 8 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='XPENG' AND handelsbenaming like '%G9%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1932 linhas, 8 grupos)
  - ❌ G9 | variant=E1L ta=e5*2018/858*00201*00 | 4890x1940x1680 wb=3000 | 230kW/312.7cv cont=80kW | fuel=[Elektriciteit] | potência incompatível: catálogo=575cv rdw=312.7cv (230kW máx)
  - ❌ G9 | variant=E2L ta=e5*2018/858*00201*01 | 4890x1940x1670 wb=3000 | 175kW/237.9cv cont=20kW | fuel=[Elektriciteit] | potência incompatível: catálogo=575cv rdw=237.9cv (175kW máx)
  - ❌ G9 | variant=A0A0 ta=e4*2018/858*00277*02 | 4890x1940x1680 wb=3000 | 258kW/350.8cv cont=110kW | fuel=[Elektriciteit] | potência incompatível: catálogo=575cv rdw=350.8cv (258kW máx)
  - ❌ G9 | variant=A0B0 ta=e4*2018/858*00277*01 | 4890x1940x1670 wb=3000 | 165kW/224.3cv cont=50kW | fuel=[Elektriciteit] | potência incompatível: catálogo=575cv rdw=224.3cv (165kW máx)
  - ❌ G9L | variant=A0B0 ta=e4*2018/858*00347*00 | 5120x2000x1790 wb=3100 | 435kW/591.4cv cont=160kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="G9" rdw="G9L"; potência incompatível: catálogo=575cv rdw=591.4cv (435kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ G9 | variant=? ta=? | 4890x1940x1670 wb=3000 | 175kW/237.9cv cont=20kW | fuel=[Elektriciteit] | potência incompatível: catálogo=575cv rdw=237.9cv (175kW máx)
  - ❌ G9 | variant=? ta=? | 4890x1940x1680 wb=3000 | 230kW/312.7cv cont=80kW | fuel=[Elektriciteit] | potência incompatível: catálogo=575cv rdw=312.7cv (230kW máx)
  - ❌ G9 | variant=A0A0 ta=e4*2018/858*00205*00 | 4890x1940x1680 wb=3000 | 230kW/312.7cv cont=80kW | fuel=[Elektriciteit] | potência incompatível: catálogo=575cv rdw=312.7cv (230kW máx)

### smart-3 — SMART #3 [ambiguo]

- Catálogo: ? cv, EV, dims {"lengthMm":4400,"widthMm":1844,"heightMm":1556,"wheelbaseMm":2785}
- Motivo: 2 famílias compatíveis (2 grupos); falta evidência para escolher variante única
- Query: `merk='SMART' AND handelsbenaming like '%3%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1003 linhas, 3 grupos)
  - ✅ #3 | variant=0000 ta=e1*2018/858*00349*03 | 4400x1840x1560 wb=2790 | 200kW/271.9cv cont=75kW | fuel=[Elektriciteit] | compatível
  - ✅ #3 | variant=0010 ta=e1*2018/858*00349*03 | 4400x1840x1560 wb=2790 | 115kW/156.4cv cont=41kW | fuel=[Elektriciteit] | compatível

### renault-clio — RENAULT CLIO [ambiguo]

- Catálogo: ? cv, PHEV, dims {"lengthMm":4116,"widthMm":1768,"heightMm":1451,"wheelbaseMm":2591}
- Motivo: 24 famílias compatíveis (24 grupos); falta evidência para escolher variante única
- Query: `merk='RENAULT' AND handelsbenaming like '%CLIO%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 372 grupos)
  - ✅ CLIO E-TECH HYBRID | variant=BH2 ta=e2*2007/46*0676*28 | 4050x1730x1440 wb=2580 | 69kW/93.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ CLIO | variant=BH2 ta=e6*2018/858*00350*00 | 4120x1770x1440 wb=2590 | 80kW/108.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ CLIO E-TECH HYBRID | variant=BH2 ta=e2*2007/46*0676*07 | 4050x1730x1440 wb=2580 | 67kW/91.1cv cont=24kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ CLIO E-TECH HYBRID | variant=BH2 ta=e2*2007/46*0676*23 | 4050x1730x1440 wb=2580 | 69kW/93.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ CLIO E-TECH HYBRID | variant=BH2 ta=e2*2007/46*0676*31 | 4050x1730x1440 wb=2580 | 69kW/93.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ CLIO E-TECH HYBRID | variant=BH2 ta=e2*2007/46*0676*24 | 4050x1730x1440 wb=2580 | 69kW/93.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ CLIO E-TECH HYBRID | variant=BH2 ta=e2*2007/46*0676*21 | 4050x1730x1440 wb=2580 | 69kW/93.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ CLIO E-TECH HYBRID | variant=BH2 ta=e2*2007/46*0676*29 | 4050x1730x1440 wb=2580 | 69kW/93.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ CLIO E-TECH HYBRID | variant=BH2 ta=e2*2007/46*0676*16 | 4050x1730x1440 wb=2580 | 67kW/91.1cv cont=24kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ CLIO E-TECH HYBRID | variant=BH2 ta=e2*2007/46*0676*25 | 4050x1730x1440 wb=2580 | 69kW/93.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ CLIO E-TECH HYBRID | variant=BH2 ta=e2*2007/46*0676*13 | 4050x1730x1440 wb=2580 | 67kW/91.1cv cont=24kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ CLIO E-TECH HYBRID | variant=BH2 ta=e2*2007/46*0676*30 | 4050x1730x1440 wb=2580 | 69kW/93.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)

### ds-automobiles-hybrid — DS N°4 HYBRID [conflito]

- Catálogo: 145 cv, HEV, dims {"lengthMm":4400,"widthMm":1830,"heightMm":1490,"wheelbaseMm":2675}
- Motivo: existem 1 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='DS' AND handelsbenaming like '%N%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5 linhas, 1 grupos)
  - ❌ NO 8 | variant=D ta=e2*2018/858*00064*07 | 4840x1900x1580 wb=2910 | 190kW/258.3cv cont=104kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="N" rdw="NO"; dimensões em conflito (>10mm em todos os campos comparados)

### polestar-4-coupe — POLESTAR 4 COUPE [conflito]

- Catálogo: 272 cv, EV, dims {"lengthMm":4840,"widthMm":1994,"heightMm":1534,"wheelbaseMm":2999}
- Motivo: existem 7 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='POLESTAR' AND handelsbenaming like '%4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2352 linhas, 7 grupos)
  - ❌ POLESTAR 4 | variant=ZPB ta=e9*2018/858*11568*00 | 4840x2010x1530 wb=3000 | 200kW/271.9cv cont=75kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 COUPE" rdw="4"
  - ❌ POLESTAR 4 | variant=ZPA ta=e9*2018/858*11568*04 | 4840x2010x1530 wb=3000 | 400kW/543.8cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 COUPE" rdw="4"; potência incompatível: catálogo=272cv rdw=543.8cv (400kW máx)
  - ❌ POLESTAR 4 | variant=4FPB ta=e9*2018/858*11568*07 | 4840x2010x1560 wb=3000 | 200kW/271.9cv cont=75kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 COUPE" rdw="4"
  - ❌ POLESTAR 4 | variant=FPA ta=e9*2018/858*11568*07 | 4840x2010x1560 wb=3000 | 400kW/543.8cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 COUPE" rdw="4"; potência incompatível: catálogo=272cv rdw=543.8cv (400kW máx)
  - ❌ POLESTAR 4 | variant=FPB ta=e9*2018/858*11568*07 | 4840x2010x1560 wb=3000 | 200kW/271.9cv cont=75kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 COUPE" rdw="4"
  - ❌ POLESTAR 4 | variant=4ZPA ta=e9*2018/858*11568*02 | 4840x2010x1530 wb=3000 | 400kW/543.8cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 COUPE" rdw="4"; potência incompatível: catálogo=272cv rdw=543.8cv (400kW máx)
  - ❌ POLESTAR 4 | variant=4FPA ta=e9*2018/858*11568*07 | 4840x2010x1560 wb=3000 | 400kW/543.8cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 COUPE" rdw="4"; potência incompatível: catálogo=272cv rdw=543.8cv (400kW máx)

### polestar-4-suv — POLESTAR 4 SUV [conflito]

- Catálogo: 272 cv, EV, dims {"lengthMm":4840,"widthMm":1994,"heightMm":1556,"wheelbaseMm":2999}
- Motivo: existem 7 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='POLESTAR' AND handelsbenaming like '%4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2352 linhas, 7 grupos)
  - ❌ POLESTAR 4 | variant=ZPB ta=e9*2018/858*11568*00 | 4840x2010x1530 wb=3000 | 200kW/271.9cv cont=75kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SUV" rdw="4"
  - ❌ POLESTAR 4 | variant=ZPA ta=e9*2018/858*11568*04 | 4840x2010x1530 wb=3000 | 400kW/543.8cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SUV" rdw="4"; potência incompatível: catálogo=272cv rdw=543.8cv (400kW máx)
  - ❌ POLESTAR 4 | variant=4FPB ta=e9*2018/858*11568*07 | 4840x2010x1560 wb=3000 | 200kW/271.9cv cont=75kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SUV" rdw="4"
  - ❌ POLESTAR 4 | variant=FPA ta=e9*2018/858*11568*07 | 4840x2010x1560 wb=3000 | 400kW/543.8cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SUV" rdw="4"; potência incompatível: catálogo=272cv rdw=543.8cv (400kW máx)
  - ❌ POLESTAR 4 | variant=FPB ta=e9*2018/858*11568*07 | 4840x2010x1560 wb=3000 | 200kW/271.9cv cont=75kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SUV" rdw="4"
  - ❌ POLESTAR 4 | variant=4ZPA ta=e9*2018/858*11568*02 | 4840x2010x1530 wb=3000 | 400kW/543.8cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SUV" rdw="4"; potência incompatível: catálogo=272cv rdw=543.8cv (400kW máx)
  - ❌ POLESTAR 4 | variant=4FPA ta=e9*2018/858*11568*07 | 4840x2010x1560 wb=3000 | 400kW/543.8cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SUV" rdw="4"; potência incompatível: catálogo=272cv rdw=543.8cv (400kW máx)

### smart-5 — SMART #5 [ambiguo]

- Catálogo: ? cv, EV, dims {"lengthMm":4695,"widthMm":1920,"heightMm":1705,"wheelbaseMm":2900}
- Motivo: 2 famílias compatíveis (2 grupos); falta evidência para escolher variante única
- Query: `merk='SMART' AND handelsbenaming like '%5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (625 linhas, 2 grupos)
  - ✅ #5 | variant=0010 ta=e1*2018/858*00532*00 | 4700x1920x1710 wb=2900 | 165kW/224.3cv cont=37kW | fuel=[Elektriciteit] | compatível
  - ✅ #5 | variant=0000 ta=e1*2018/858*00532*04 | 4700x1920x1710 wb=2900 | 267kW/363cv cont=85kW | fuel=[Elektriciteit] | compatível

### bmw-ix5 — BMW IX5 [sem_registo]

- Catálogo: 578 cv, EV, dims {"lengthMm":4994,"widthMm":2000,"heightMm":1748,"wheelbaseMm":3035}
- Motivo: nenhum registo RDW encontrado para o modelo base
- Query: `merk='BMW' AND handelsbenaming like '%IX5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (0 linhas, 0 grupos)

### bmw-ix4 — BMW IX4 [sem_registo]

- Catálogo: 469 cv, EV, dims {"lengthMm":4782,"widthMm":1895,"heightMm":1595,"wheelbaseMm":2897}
- Motivo: nenhum registo RDW encontrado para o modelo base
- Query: `merk='BMW' AND handelsbenaming like '%IX4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (0 linhas, 0 grupos)

### bmw-x5 — BMW X5 [ambiguo]

- Catálogo: 400 cv, HEV, dims {"lengthMm":4994,"widthMm":2000,"heightMm":1751,"wheelbaseMm":3035}
- Motivo: 203 famílias compatíveis (217 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%X5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 243 grupos)
  - ✅ X5 xDrive45e | variant=TA61 ta=e1*2007/46*1918*14 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X5 xDrive45e | variant=TA61 ta=e1*2007/46*1918*13 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X5 XDRIVE45E | variant=TA61 ta=e1*2007/46*1918*09 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X5 XDRIVE45E | variant=TA61 ta=e1*2007/46*1918*10 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X5 XDRIVE40E | variant=KT01 ta=e1*2007/46*0421*16 | 4890x1940x1760 wb=2930 | 180kW/244.7cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X5 XDRIVE45E | variant=TA61 ta=e1*2007/46*1918*11 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X5 XDRIVE50E | variant=41EU ta=e1*2007/46*1918*21 | 4940x2000x1760 wb=2980 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X5 XDRIVE50E | variant=41EU ta=e1*2007/46*1918*20 | 4940x2000x1760 wb=2980 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X5 XDRIVE50E | variant=41EU ta=e1*2007/46*1918*16 | 4940x2000x1760 wb=2980 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X5 xDrive50e | variant=41EU ta=e1*2007/46*1918*15 | 4940x2000x1760 wb=2980 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X5 XDRIVE45E | variant=TA61 ta=e1*2007/46*1918*08 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X5 XDRIVE50E | variant=41EU ta=e1*2007/46*1918*19 | 4940x2000x1760 wb=2980 | 230kW/312.7cv cont=57kW | fuel=[Benzine,Elektriciteit] | compatível

### bmw-serie-5-berlina-phev — BMW SERIE 5 BERLINA PHEV [conflito]

- Catálogo: 340 cv, EV, dims {"lengthMm":5060,"widthMm":1900,"heightMm":1515,"wheelbaseMm":2995}
- Motivo: existem 630 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%SERIE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1823 linhas, 630 grupos)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2001/116*0287*16 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*00 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM31 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 150kW/203.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="Z SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=203.9cv (150kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UE31 ta=e1*2001/116*0287*15 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=2R11 ta=e1*2007/46*0283*14 | 4330x1770x1420 wb=2690 | 80kW/108.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=108.8cv (80kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*01 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=140.0cv (103kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=1A11 ta=e1*2007/46*0283*12 | 4320x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*02 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=140.0cv (103kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=1R51 ta=e1*2007/46*0283*20 | 4330x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*07 | 4320x1800x1430 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM71 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="Z SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=305.9cv (225kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UE31 ta=e1*2001/116*0287*16 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### bmw-serie-5-berlina — BMW SERIE 5 BERLINA [conflito]

- Catálogo: 208 cv, EV, dims {"lengthMm":5060,"widthMm":1900,"heightMm":1515,"wheelbaseMm":2995}
- Motivo: existem 639 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%SERIE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1823 linhas, 639 grupos)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2001/116*0287*16 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=208cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*00 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=208cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM31 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 150kW/203.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="Z SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=208cv rdw=203.9cv (150kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*01 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=208cv rdw=140.0cv (103kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UE31 ta=e1*2001/116*0287*15 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=208cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=2R11 ta=e1*2007/46*0283*14 | 4330x1770x1420 wb=2690 | 80kW/108.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=208cv rdw=108.8cv (80kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*02 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=208cv rdw=140.0cv (103kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*02 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=208cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=1A11 ta=e1*2007/46*0283*12 | 4320x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=208cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*00 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=208cv rdw=140.0cv (103kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM71 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="Z SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=208cv rdw=305.9cv (225kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UE51 ta=e1*2007/46*0283*00 | 4240x1750x1420 wb=2660 | 105kW/142.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=208cv rdw=142.8cv (105kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### bmw-4-series-coupe — BMW 4 SERIES COUPE [conflito]

- Catálogo: 184 cv, Petrol, dims {"lengthMm":4768,"widthMm":1852,"heightMm":1383,"wheelbaseMm":2851}
- Motivo: existem 796 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 796 grupos)
  - ❌ I4 EDRIVE40 | variant=71AW ta=e1*2018/858*00122*05 | 4780x1850x1450 wb=2860 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES COUPE" rdw="I4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=184cv rdw=339.9cv (250kW máx)
  - ❌ X5 xDrive45e | variant=TA61 ta=e1*2007/46*1918*14 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES COUPE" rdw="X5"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=184cv rdw=285.5cv (210kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE45E | variant=TA61 ta=e1*2007/46*1918*13 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES COUPE" rdw="X5"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=184cv rdw=285.5cv (210kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE40E | variant=KT01 ta=e1*2007/46*0421*16 | 4890x1940x1760 wb=2930 | 180kW/244.7cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES COUPE" rdw="X5"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=184cv rdw=244.7cv (180kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ IX3 40 | variant=11HR ta=e1*2018/858*00579*03 | 4780x1900x1640 wb=2900 | 235kW/319.5cv cont=110kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES COUPE" rdw="IX3"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=184cv rdw=319.5cv (235kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE45E | variant=TA61 ta=e1*2007/46*1918*09 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="4 SERIES COUPE" rdw="X5"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=184cv rdw=285.5cv (210kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ I4 M50 | variant=31AW ta=e1*2018/858*00122*05 | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES COUPE" rdw="I4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=184cv rdw=543.8cv (400kW máx)
  - ❌ I4 EDRIVE35 | variant=11HD ta=e1*2018/858*00122*08 | 4780x1850x1450 wb=2860 | 210kW/285.5cv cont=80kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES COUPE" rdw="I4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=184cv rdw=285.5cv (210kW máx)
  - ❌ X5 xDrive45e | variant=TA61 ta=e1*2007/46*1918*08 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES COUPE" rdw="X5"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=184cv rdw=285.5cv (210kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ I5 EDRIVE40 | variant=31FK ta=e1*2018/858*00317*00 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES COUPE" rdw="I5"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=184cv rdw=339.9cv (250kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 420I | variant=11AV ta=e1*2018/858*00122*07 | 4780x1850x1440 wb=2860 | 135kW/183.5cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="4 SERIES COUPE" rdw="420I"
  - ❌ IX XDRIVE40 | variant=11CF ta=e1*2018/858*00109*02 | 4950x1970x1700 wb=3000 | 240kW/326.3cv cont=102kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES COUPE" rdw="IX"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=184cv rdw=326.3cv (240kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### bmw-i5-touring — BMW I5 TOURING [conflito]

- Catálogo: 340 cv, EV, dims {"lengthMm":5060,"widthMm":1900,"heightMm":1515,"wheelbaseMm":2995}
- Motivo: existem 15 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%I5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (4215 linhas, 15 grupos)
  - ❌ I5 EDRIVE40 | variant=31FK ta=e1*2018/858*00317*00 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"
  - ❌ I5 EDRIVE40 | variant=61HG ta=e1*2018/858*00317*07 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"
  - ❌ I5 EDRIVE40 | variant=11HH ta=e1*2018/858*00317*03 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"
  - ❌ I5 EDRIVE40 | variant=71HH ta=e1*2018/858*00317*08 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"
  - ❌ I5 EDRIVE40 | variant=71HH ta=e1*2018/858*00317*05 | 5060x1900x1510 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"
  - ❌ I5 M60 XDRIVE | variant=41FK ta=e1*2018/858*00317*01 | 5060x1900x1510 wb=3000 | 442kW/601cv cont=127kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=601.0cv (442kW máx)
  - ❌ I5 M60 XDRIVE | variant=31HH ta=e1*2018/858*00317*02 | 5060x1900x1510 wb=3000 | 442kW/601cv cont=127kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=601.0cv (442kW máx)
  - ❌ I5 XDRIVE40 | variant=51HH ta=e1*2018/858*00317*06 | 5060x1900x1520 wb=3000 | 290kW/394.3cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=394.3cv (290kW máx)
  - ❌ I5 M60 XDRIVE | variant=41HG ta=e1*2018/858*00317*05 | 5060x1900x1510 wb=3000 | 442kW/601cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=601.0cv (442kW máx)
  - ❌ I5 M60 XDRIVE | variant=61HH ta=e1*2018/858*00317*07 | 5060x1900x1510 wb=3000 | 442kW/601cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=601.0cv (442kW máx)
  - ❌ I5 XDRIVE40 | variant=11HG ta=e1*2018/858*00317*03 | 5060x1900x1520 wb=3000 | 290kW/394.3cv cont=127kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=394.3cv (290kW máx)
  - ❌ I5 XDRIVE40 | variant=31HG ta=e1*2018/858*00317*08 | 5060x1900x1520 wb=3000 | 290kW/394.3cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=394.3cv (290kW máx)

### bmw-i3-berlina — BMW I3 BERLINA [conflito]

- Catálogo: 469 cv, EV, dims {"lengthMm":4760,"widthMm":1865,"heightMm":1480,"wheelbaseMm":2897}
- Motivo: existem 4 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%I3%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (517 linhas, 4 grupos)
  - ❌ I3 50 XDRIVE | variant=51JB ta=e1*2018/858*00664*00 | 4760x1870x1480 wb=2900 | 345kW/469.1cv cont=170kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I3 BERLINA" rdw="I3"
  - ❌ I3 40 XDRIVE | variant=31JB ta=e1*2018/858*00664*01 | 4760x1870x1480 wb=2900 | 123kW/167.2cv cont=71kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I3 BERLINA" rdw="I3"; potência incompatível: catálogo=469cv rdw=167.2cv (123kW máx)
  - ❌ I3 | variant=? ta=? | 4010x1780x1580 wb=2570 | 22kW/29.9cv cont=123kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="I3 BERLINA" rdw="I3"; motorização incompatível: catálogo=EV rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=469cv rdw=29.9cv (22kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ I3 | variant=? ta=? | 4010x2040x1580 wb=2570 | 28kW/38.1cv cont=27kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="I3 BERLINA" rdw="I3"; motorização incompatível: catálogo=EV rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=469cv rdw=38.1cv (28kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### bmw-i5-touring-m60-xdrive — BMW I5 TOURING M60 XDRIVE [conflito]

- Catálogo: 340 cv, EV, dims {"lengthMm":5060,"widthMm":1900,"heightMm":1515,"wheelbaseMm":2995}
- Motivo: existem 15 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%I5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (4215 linhas, 15 grupos)
  - ❌ I5 EDRIVE40 | variant=31FK ta=e1*2018/858*00317*03 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"
  - ❌ I5 EDRIVE40 | variant=11HH ta=e1*2018/858*00317*02 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"
  - ❌ I5 EDRIVE40 | variant=61HG ta=e1*2018/858*00317*07 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"
  - ❌ I5 EDRIVE40 | variant=71HH ta=e1*2018/858*00317*07 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"
  - ❌ I5 EDRIVE40 | variant=71HH ta=e1*2018/858*00317*05 | 5060x1900x1510 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"
  - ❌ I5 M60 XDRIVE | variant=41FK ta=e1*2018/858*00317*01 | 5060x1900x1510 wb=3000 | 442kW/601cv cont=127kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=601.0cv (442kW máx)
  - ❌ I5 M60 XDRIVE | variant=31HH ta=e1*2018/858*00317*02 | 5060x1900x1510 wb=3000 | 442kW/601cv cont=127kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=601.0cv (442kW máx)
  - ❌ I5 XDRIVE40 | variant=51HH ta=e1*2018/858*00317*06 | 5060x1900x1520 wb=3000 | 290kW/394.3cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=394.3cv (290kW máx)
  - ❌ I5 M60 XDRIVE | variant=61HH ta=e1*2018/858*00317*08 | 5060x1900x1510 wb=3000 | 442kW/601cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=601.0cv (442kW máx)
  - ❌ I5 M60 XDRIVE | variant=41HG ta=e1*2018/858*00317*05 | 5060x1900x1510 wb=3000 | 442kW/601cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=601.0cv (442kW máx)
  - ❌ I5 XDRIVE40 | variant=11HG ta=e1*2018/858*00317*03 | 5060x1900x1520 wb=3000 | 290kW/394.3cv cont=127kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=394.3cv (290kW máx)
  - ❌ I5 XDRIVE40 | variant=31HG ta=e1*2018/858*00317*05 | 5060x1900x1520 wb=3000 | 290kW/394.3cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I5 TOURING" rdw="I5"; potência incompatível: catálogo=340cv rdw=394.3cv (290kW máx)

### bmw-i4-gran-coupe — BMW I4 GRAN COUPE [conflito]

- Catálogo: 340 cv, EV, dims {"lengthMm":4783,"widthMm":1852,"heightMm":1448,"wheelbaseMm":2856}
- Motivo: existem 12 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%I4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 12 grupos)
  - ❌ I4 EDRIVE40 | variant=71AW ta=e1*2018/858*00122*06 | 4780x1850x1450 wb=2860 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 GRAN COUPE" rdw="I4"
  - ❌ I4 M50 | variant=31AW ta=e1*2018/858*00122*04 | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 GRAN COUPE" rdw="I4"; potência incompatível: catálogo=340cv rdw=543.8cv (400kW máx)
  - ❌ I4 EDRIVE40 | variant=61HD ta=e1*2018/858*00122*13 | 4780x1850x1450 wb=2860 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 GRAN COUPE" rdw="I4"
  - ❌ I4 EDRIVE35 | variant=51HD ta=e1*2018/858*00122*12 | 4780x1850x1450 wb=2860 | 210kW/285.5cv cont=85kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 GRAN COUPE" rdw="I4"; potência incompatível: catálogo=340cv rdw=285.5cv (210kW máx)
  - ❌ I4 EDRIVE35 | variant=41AW ta=e1*2018/858*00122*06 | 4780x1850x1450 wb=2860 | 210kW/285.5cv cont=80kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 GRAN COUPE" rdw="I4"; potência incompatível: catálogo=340cv rdw=285.5cv (210kW máx)
  - ❌ I4 EDRIVE40 | variant=21HD ta=e1*2018/858*00122*10 | 4780x1850x1450 wb=2860 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 GRAN COUPE" rdw="I4"
  - ❌ I4 EDRIVE35 | variant=11HD ta=e1*2018/858*00122*08 | 4780x1850x1450 wb=2860 | 210kW/285.5cv cont=80kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 GRAN COUPE" rdw="I4"; potência incompatível: catálogo=340cv rdw=285.5cv (210kW máx)
  - ❌ I4 M60 XDRIVE | variant=71HD ta=e1*2018/858*00122*12 | 4780x1850x1450 wb=2860 | 442kW/601cv cont=145kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 GRAN COUPE" rdw="I4"; potência incompatível: catálogo=340cv rdw=601.0cv (442kW máx)
  - ❌ I4 M50 XDRIVE | variant=31HD ta=e1*2018/858*00122*08 | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 GRAN COUPE" rdw="I4"; potência incompatível: catálogo=340cv rdw=543.8cv (400kW máx)
  - ❌ I4 XDRIVE40 | variant=41HD ta=e1*2018/858*00122*08 | 4780x1850x1450 wb=2860 | 295kW/401.1cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 GRAN COUPE" rdw="I4"; potência incompatível: catálogo=340cv rdw=401.1cv (295kW máx)
  - ❌ I4 M50 | variant=? ta=? | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=?kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 GRAN COUPE" rdw="I4"; potência incompatível: catálogo=340cv rdw=543.8cv (400kW máx)
  - ❌ I4 EDRIVE40 | variant=? ta=? | 4780x1850x1450 wb=2860 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 GRAN COUPE" rdw="I4"

### bmw-i4-m60-xdrive-gran-coupe — BMW I4 M60 XDRIVE GRAN COUPE [conflito]

- Catálogo: 601 cv, EV, dims {"lengthMm":4783,"widthMm":1852,"heightMm":1448,"wheelbaseMm":2856}
- Motivo: existem 12 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%I4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 12 grupos)
  - ❌ I4 EDRIVE40 | variant=71AW ta=e1*2018/858*00122*05 | 4780x1850x1450 wb=2860 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 COUPE" rdw="I4"; potência incompatível: catálogo=601cv rdw=339.9cv (250kW máx)
  - ❌ I4 M50 | variant=31AW ta=e1*2018/858*00122*05 | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 COUPE" rdw="I4"; potência incompatível: catálogo=601cv rdw=543.8cv (400kW máx)
  - ❌ I4 EDRIVE40 | variant=61HD ta=e1*2018/858*00122*12 | 4780x1850x1450 wb=2860 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 COUPE" rdw="I4"; potência incompatível: catálogo=601cv rdw=339.9cv (250kW máx)
  - ❌ I4 EDRIVE35 | variant=51HD ta=e1*2018/858*00122*13 | 4780x1850x1450 wb=2860 | 210kW/285.5cv cont=85kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 COUPE" rdw="I4"; potência incompatível: catálogo=601cv rdw=285.5cv (210kW máx)
  - ❌ I4 EDRIVE35 | variant=41AW ta=e1*2018/858*00122*07 | 4780x1850x1450 wb=2860 | 210kW/285.5cv cont=80kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 COUPE" rdw="I4"; potência incompatível: catálogo=601cv rdw=285.5cv (210kW máx)
  - ❌ I4 EDRIVE40 | variant=21HD ta=e1*2018/858*00122*10 | 4780x1850x1450 wb=2860 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 COUPE" rdw="I4"; potência incompatível: catálogo=601cv rdw=339.9cv (250kW máx)
  - ❌ I4 EDRIVE35 | variant=11HD ta=e1*2018/858*00122*08 | 4780x1850x1450 wb=2860 | 210kW/285.5cv cont=80kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 COUPE" rdw="I4"; potência incompatível: catálogo=601cv rdw=285.5cv (210kW máx)
  - ❌ I4 M60 XDRIVE | variant=71HD ta=e1*2018/858*00122*12 | 4780x1850x1450 wb=2860 | 442kW/601cv cont=145kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 COUPE" rdw="I4"
  - ❌ I4 M50 XDRIVE | variant=31HD ta=e1*2018/858*00122*08 | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 COUPE" rdw="I4"; potência incompatível: catálogo=601cv rdw=543.8cv (400kW máx)
  - ❌ I4 XDRIVE40 | variant=41HD ta=e1*2018/858*00122*13 | 4780x1850x1450 wb=2860 | 295kW/401.1cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 COUPE" rdw="I4"; potência incompatível: catálogo=601cv rdw=401.1cv (295kW máx)
  - ❌ I4 EDRIVE40 | variant=? ta=? | 4780x1850x1450 wb=2860 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 COUPE" rdw="I4"; potência incompatível: catálogo=601cv rdw=339.9cv (250kW máx)
  - ❌ I4 M50 | variant=? ta=? | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=?kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="I4 COUPE" rdw="I4"; potência incompatível: catálogo=601cv rdw=543.8cv (400kW máx)

### bmw-xm — BMW XM [ambiguo]

- Catálogo: 748 cv, PHEV, dims {"lengthMm":5110,"widthMm":2005,"heightMm":1755,"wheelbaseMm":3105}
- Motivo: 15 famílias compatíveis (15 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%XM%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (900 linhas, 24 grupos)
  - ✅ XM 50E | variant=11CS ta=e1*2007/46*2066*09 | 5110x2010x1760 wb=3110 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ XM 50E | variant=11CS ta=e1*2007/46*2066*10 | 5110x2010x1760 wb=3110 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ XM | variant=21CS ta=e1*2007/46*2066*08 | 5110x2010x1760 wb=3110 | 360kW/489.5cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ XM | variant=21CS ta=e1*2007/46*2066*07 | 5110x2010x1760 wb=3110 | 360kW/489.5cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ XM | variant=21CS ta=e1*2007/46*2066*06 | 5110x2010x1760 wb=3110 | 360kW/489.5cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ XM 50E | variant=11CS ta=e1*2007/46*2066*14 | 5110x2010x1760 wb=3110 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ XM 50E | variant=11CS ta=e1*2007/46*2066*15 | 5110x2010x1760 wb=3110 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ XM 50E | variant=11CS ta=e1*2007/46*2066*11 | 5110x2010x1760 wb=3110 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ XM 50E | variant=11CS ta=e1*2007/46*2066*13 | 5110x2010x1760 wb=3110 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ XM 50E | variant=11CS ta=e1*2007/46*2066*08 | 5110x2010x1760 wb=3110 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ XM 50E | variant=11CS ta=e1*2007/46*2066*12 | 5110x2010x1760 wb=3110 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ XM | variant=21CS ta=e1*2007/46*2066*09 | 5110x2010x1760 wb=3110 | 360kW/489.5cv cont=57kW | fuel=[Benzine,Elektriciteit] | compatível

### bmw-x3-phev — BMW X3 PHEV [ambiguo]

- Catálogo: 272 cv, PHEV, dims {"lengthMm":4755,"widthMm":1920,"heightMm":1660,"wheelbaseMm":2865}
- Motivo: 54 famílias compatíveis (54 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%X3%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 221 grupos)
  - ✅ X3 30E XDRIVE | variant=65GP ta=e1*2018/858*00409*05 | 4760x1920x1660 wb=2870 | 140kW/190.3cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 xDrive30e | variant=TS11 ta=e1*2007/46*1797*10 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*15 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 XDRIVE30E | variant=TS11 ta=e1*2007/46*1797*11 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*12 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 XDRIVE30E | variant=TS11 ta=e1*2007/46*1797*08 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*13 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 XDRIVE30E | variant=TS11 ta=e1*2007/46*1797*07 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*14 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*16 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*17 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 M50 XDRIVE | variant=71GP ta=e1*2018/858*00409*02 | 4760x1920x1660 wb=2870 | 280kW/380.7cv cont=10kW | fuel=[Elektriciteit,Benzine] | compatível

### bmw-serie-7-berlina — BMW SERIE 7 BERLINA [conflito]

- Catálogo: 489 cv, PHEV, dims {"lengthMm":5395,"widthMm":1950,"heightMm":1550,"wheelbaseMm":3215}
- Motivo: existem 603 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%SERIE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1823 linhas, 603 grupos)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*00 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2001/116*0287*16 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*01 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM31 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 150kW/203.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="Z SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UE31 ta=e1*2001/116*0287*15 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*02 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=2R11 ta=e1*2007/46*0283*14 | 4330x1770x1420 wb=2690 | 80kW/108.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*02 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=1R51 ta=e1*2007/46*0283*18 | 4330x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UE51 ta=e1*2007/46*0283*00 | 4240x1750x1420 wb=2660 | 105kW/142.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*00 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM71 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="Z SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)

### bmw-m5-berlina — BMW M5 BERLINA [conflito]

- Catálogo: 727 cv, PHEV, dims {"lengthMm":5096,"widthMm":1970,"heightMm":1510,"wheelbaseMm":2857}
- Motivo: existem 178 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%M5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 178 grupos)
  - ❌ I4 M50 | variant=31AW ta=e1*2018/858*00122*03 | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="M5 BERLINA" rdw="I4"; motorização incompatível: catálogo=PHEV rdw=[Elektriciteit]
  - ❌ M5 | variant=81GV ta=e1*2018/858*00451*01 | 5100x1970x1520 wb=3010 | 430kW/584.6cv cont=57kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M5 BERLINA" rdw="M5"
  - ❌ M5 | variant=81FK ta=e1*2018/858*00451*01 | 5100x1970x1510 wb=3010 | 430kW/584.6cv cont=57kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M5 BERLINA" rdw="M5"
  - ❌ X3 M50 XDRIVE | variant=71GP ta=e1*2018/858*00409*02 | 4760x1920x1660 wb=2870 | 280kW/380.7cv cont=10kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M5 BERLINA" rdw="X3"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ I4 M50 XDRIVE | variant=31HD ta=e1*2018/858*00122*08 | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="M5 BERLINA" rdw="I4"; motorização incompatível: catálogo=PHEV rdw=[Elektriciteit]
  - ❌ M5 | variant=JF01 ta=e1*2007/46*1828*00 | 4970x1900x1470 wb=2980 | 441kW/599.6cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M5 BERLINA" rdw="M5"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 M50D | variant=CV01 ta=e1*2007/46*1918*00 | 4920x2000x1750 wb=2980 | 294kW/399.7cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="M5 BERLINA" rdw="X5"; motorização incompatível: catálogo=PHEV rdw=[Diesel]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M5 COMPETITION | variant=JF01 ta=e1*2007/46*1828*01 | 4970x1900x1470 wb=2980 | 460kW/625.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M5 BERLINA" rdw="M5 COMPETITION"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 M50D | variant=CV01 ta=e1*2007/46*1918*01 | 4920x2000x1750 wb=2980 | 294kW/399.7cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="M5 BERLINA" rdw="X5"; motorização incompatível: catálogo=PHEV rdw=[Diesel]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 M50i | variant=JU41 ta=e1*2007/46*1918*14 | 4920x2000x1750 wb=2980 | 390kW/530.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M5 BERLINA" rdw="X5"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M550I XDRIVE | variant=JB91 ta=e1*2007/46*1688*02 | 4960x1870x1470 wb=2980 | 340kW/462.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M5 BERLINA" rdw="M550I"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M550I XDRIVE | variant=JB91 ta=e1*2007/46*1688*01 | 4960x1870x1470 wb=2980 | 340kW/462.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M5 BERLINA" rdw="M550I"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)

### bmw-5-series-touring-phev — BMW 5 SERIES TOURING PHEV [conflito]

- Catálogo: 340 cv, EV, dims {"lengthMm":5060,"widthMm":1900,"heightMm":1515,"wheelbaseMm":2995}
- Motivo: existem 792 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 792 grupos)
  - ❌ X1 XDRIVE25E | variant=21EF ta=e1*2018/858*00153*04 | 4500x1850x1630 wb=2690 | 100kW/136cv cont=60kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="X1"; motorização incompatível: catálogo=EV rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=340cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ IX3 50 XDRIVE | variant=31HR ta=e1*2018/858*00579*01 | 4780x1900x1640 wb=2900 | 345kW/469.1cv cont=170kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="IX3"; potência incompatível: catálogo=340cv rdw=469.1cv (345kW máx)
  - ❌ R 1250 GS Adventure | variant=0M11 ta=e1*168/2013*00071*03 | 2270x980x1520 wb=1500 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="R"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=136.0cv (100kW máx)
  - ❌ X5 xDrive45e | variant=TA61 ta=e1*2007/46*1918*14 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="X5"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=340cv rdw=285.5cv (210kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 530E | variant=21GV ta=e1*2018/858*00360*03 | 5060x1900x1520 wb=3000 | 140kW/190.3cv cont=57kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="530E"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=340cv rdw=190.3cv (140kW máx)
  - ❌ X5 xDrive45e | variant=TA61 ta=e1*2007/46*1918*13 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="X5"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=340cv rdw=285.5cv (210kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE50E | variant=41EU ta=e1*2007/46*1918*20 | 4940x2000x1760 wb=2980 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="X5"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=340cv rdw=312.7cv (230kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ R 1250 GS | variant=0M01 ta=e1*168/2013*00071*01 | 2210x900x1490 wb=1510 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="R"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=340cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X1 xDrive25e | variant=71AB ta=e1*2007/46*1676*13 | 4450x1820x1580 wb=2670 | 92kW/125.1cv cont=28kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="X1"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=340cv rdw=125.1cv (92kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M5 | variant=81GV ta=e1*2018/858*00451*01 | 5100x1970x1520 wb=3010 | 430kW/584.6cv cont=57kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="M5"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=340cv rdw=584.6cv (430kW máx)
  - ❌ X5 XDRIVE40E | variant=KT01 ta=e1*2007/46*0421*16 | 4890x1940x1760 wb=2930 | 180kW/244.7cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="X5"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=340cv rdw=244.7cv (180kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE50E | variant=41EU ta=e1*2007/46*1918*23 | 4940x2000x1760 wb=2980 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="X5"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=340cv rdw=312.7cv (230kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### bmw-m5-touring — BMW M5 TOURING [conflito]

- Catálogo: 727 cv, PHEV, dims {"lengthMm":5096,"widthMm":1970,"heightMm":1516,"wheelbaseMm":3006}
- Motivo: existem 179 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%M5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 179 grupos)
  - ❌ I4 M50 | variant=31AW ta=e1*2018/858*00122*04 | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="M5 TOURING" rdw="I4"; motorização incompatível: catálogo=PHEV rdw=[Elektriciteit]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M5 | variant=81GV ta=e1*2018/858*00451*03 | 5100x1970x1520 wb=3010 | 400kW/543.8cv cont=57kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M5 TOURING" rdw="M5"
  - ❌ M5 | variant=81FK ta=e1*2018/858*00451*03 | 5100x1970x1510 wb=3010 | 400kW/543.8cv cont=57kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M5 TOURING" rdw="M5"
  - ❌ X3 M50 XDRIVE | variant=71GP ta=e1*2018/858*00409*02 | 4760x1920x1660 wb=2870 | 280kW/380.7cv cont=10kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M5 TOURING" rdw="X3"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ I4 M50 XDRIVE | variant=31HD ta=e1*2018/858*00122*08 | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="M5 TOURING" rdw="I4"; motorização incompatível: catálogo=PHEV rdw=[Elektriciteit]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M5 | variant=JF01 ta=e1*2007/46*1828*00 | 4970x1900x1470 wb=2980 | 441kW/599.6cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M5 TOURING" rdw="M5"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 M50I | variant=JU41 ta=e1*2007/46*1918*14 | 4920x2000x1750 wb=2980 | 390kW/530.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M5 TOURING" rdw="X5"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 M50D | variant=CV01 ta=e1*2007/46*1918*01 | 4920x2000x1750 wb=2980 | 294kW/399.7cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="M5 TOURING" rdw="X5"; motorização incompatível: catálogo=PHEV rdw=[Diesel]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 M50D | variant=CV01 ta=e1*2007/46*1918*00 | 4920x2000x1750 wb=2980 | 294kW/399.7cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="M5 TOURING" rdw="X5"; motorização incompatível: catálogo=PHEV rdw=[Diesel]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M5 COMPETITION | variant=JF01 ta=e1*2007/46*1828*01 | 4970x1900x1470 wb=2980 | 460kW/625.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M5 TOURING" rdw="M5 COMPETITION"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M550I XDRIVE | variant=JB91 ta=e1*2007/46*1688*01 | 4960x1870x1470 wb=2980 | 340kW/462.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M5 TOURING" rdw="M550I"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 M50I | variant=JU41 ta=e1*2007/46*1918*06 | 4920x2000x1750 wb=2980 | 390kW/530.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M5 TOURING" rdw="X5"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)

### bmw-serie-3-berlina-hibrido-plug-in — BMW SERIE 3 BERLINA HIBRIDO PLUG IN [conflito]

- Catálogo: 292 cv, PHEV, dims {"lengthMm":4713,"widthMm":1827,"heightMm":1446,"wheelbaseMm":2851}
- Motivo: existem 630 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%SERIE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1823 linhas, 630 grupos)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2001/116*0287*16 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*00 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM31 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 150kW/203.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="Z SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UE31 ta=e1*2001/116*0287*15 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=2R11 ta=e1*2007/46*0283*14 | 4330x1770x1420 wb=2690 | 80kW/108.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*01 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*02 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*02 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=1A11 ta=e1*2007/46*0283*12 | 4320x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM71 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="Z SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=1R51 ta=e1*2007/46*0283*20 | 4330x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*07 | 4320x1800x1430 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)

### bmw-serie-3-touring-hibrido-plug-in — BMW SERIE 3 TOURING HIBRIDO PLUG IN [conflito]

- Catálogo: 292 cv, PHEV, dims {"lengthMm":4713,"widthMm":1827,"heightMm":1448,"wheelbaseMm":2851}
- Motivo: existem 622 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%SERIE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1823 linhas, 622 grupos)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2001/116*0287*16 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE TOURING" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*00 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE TOURING" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UE31 ta=e1*2001/116*0287*15 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE TOURING" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*01 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE TOURING" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM31 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 150kW/203.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE TOURING" rdw="Z SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=2R11 ta=e1*2007/46*0283*14 | 4330x1770x1420 wb=2690 | 80kW/108.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE TOURING" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*02 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE TOURING" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*02 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE TOURING" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=1A11 ta=e1*2007/46*0283*12 | 4320x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE TOURING" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM71 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE TOURING" rdw="Z SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UE31 ta=e1*2001/116*0287*16 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE TOURING" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=1R51 ta=e1*2007/46*0283*20 | 4330x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE TOURING" rdw="1 SERIES"; motorização incompatível: catálogo=PHEV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)

### bmw-serie-2-active-tourer — BMW SERIE 2 ACTIVE TOURER [conflito]

- Catálogo: 122 cv, Petrol, dims {"lengthMm":4386,"widthMm":1824,"heightMm":1576,"wheelbaseMm":2670}
- Motivo: existem 622 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%SERIE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1823 linhas, 622 grupos)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2001/116*0287*16 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*00 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"
  - ❌ 1 SERIES | variant=UE31 ta=e1*2001/116*0287*15 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*01 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=122cv rdw=140.0cv (103kW máx)
  - ❌ 1 SERIES | variant=2R11 ta=e1*2007/46*0283*14 | 4330x1770x1420 wb=2690 | 80kW/108.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=122cv rdw=108.8cv (80kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM31 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 150kW/203.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="Z SERIES"; potência incompatível: catálogo=122cv rdw=203.9cv (150kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*02 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=122cv rdw=140.0cv (103kW máx)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*02 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"
  - ❌ 1 SERIES | variant=1A11 ta=e1*2007/46*0283*12 | 4320x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=122cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UE51 ta=e1*2007/46*0283*00 | 4240x1750x1420 wb=2660 | 105kW/142.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=122cv rdw=142.8cv (105kW máx)
  - ❌ 1 SERIES | variant=UF11 ta=e1*2001/116*0287*09 | 4230x1750x1430 wb=2660 | 85kW/115.6cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=122cv rdw=115.6cv (85kW máx)
  - ❌ 1 SERIES | variant=1R51 ta=e1*2007/46*0283*20 | 4330x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=122cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### bmw-x7 — BMW X7 [ambiguo]

- Catálogo: 381 cv, HEV, dims {"lengthMm":5181,"widthMm":2000,"heightMm":1835,"wheelbaseMm":3105}
- Motivo: 61 famílias compatíveis (65 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%X7%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (984 linhas, 65 grupos)
  - ✅ X7 XDRIVE40I | variant=21EM ta=e1*2007/46*1952*09 | 5180x2000x1840 wb=3110 | 280kW/380.7cv cont=9kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X7 XDRIVE40I | variant=CW21 ta=e1*2007/46*1952*00 | 5150x2000x1810 wb=3110 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=CW21 ta=e1*2007/46*1952*03 | 5150x2000x1810 wb=3110 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X7 M60i xDrive | variant=31EM ta=e1*2007/46*1952*09 | 5180x2000x1840 wb=3110 | 390kW/530.3cv cont=9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=CW21 ta=e1*2007/46*1952*06 | 5150x2000x1810 wb=3110 | 245kW/333.1cv cont=?kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=CW21 ta=e1*2007/46*1952*02 | 5150x2000x1810 wb=3110 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=CW21 ta=e1*2007/46*1952*07 | 5150x2000x1810 wb=3110 | 245kW/333.1cv cont=?kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=CW21 ta=e1*2007/46*1952*01 | 5150x2000x1810 wb=3110 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=21EM ta=e1*2007/46*1952*13 | 5180x2000x1840 wb=3110 | 280kW/380.7cv cont=9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=21EM ta=e1*2007/46*1952*11 | 5180x2000x1840 wb=3110 | 280kW/380.7cv cont=9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=21EM ta=e1*2007/46*1952*14 | 5180x2000x1840 wb=3110 | 280kW/380.7cv cont=9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X7 XDRIVE40D | variant=TB41 ta=e1*2007/46*1952*05 | 5150x2000x1810 wb=3110 | 250kW/339.9cv cont=?kW | fuel=[Diesel,Elektriciteit] | compatível

### bmw-x7-m60i — BMW X7 M60I [ambiguo]

- Catálogo: 530 cv, HEV, dims {"lengthMm":5181,"widthMm":2000,"heightMm":1835,"wheelbaseMm":3105}
- Motivo: 64 famílias compatíveis (67 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%X7%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (984 linhas, 67 grupos)
  - ✅ X7 XDRIVE40I | variant=21EM ta=e1*2007/46*1952*09 | 5180x2000x1840 wb=3110 | 280kW/380.7cv cont=9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=CW21 ta=e1*2007/46*1952*00 | 5150x2000x1810 wb=3110 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=CW21 ta=e1*2007/46*1952*03 | 5150x2000x1810 wb=3110 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X7 M60i xDrive | variant=31EM ta=e1*2007/46*1952*09 | 5180x2000x1840 wb=3110 | 390kW/530.3cv cont=9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=CW21 ta=e1*2007/46*1952*06 | 5150x2000x1810 wb=3110 | 245kW/333.1cv cont=?kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=CW21 ta=e1*2007/46*1952*02 | 5150x2000x1810 wb=3110 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=CW21 ta=e1*2007/46*1952*01 | 5150x2000x1810 wb=3110 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=21EM ta=e1*2007/46*1952*13 | 5180x2000x1840 wb=3110 | 280kW/380.7cv cont=9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=CW21 ta=e1*2007/46*1952*07 | 5150x2000x1810 wb=3110 | 245kW/333.1cv cont=?kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=21EM ta=e1*2007/46*1952*14 | 5180x2000x1840 wb=3110 | 280kW/380.7cv cont=9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X7 XDRIVE40I | variant=21EM ta=e1*2007/46*1952*11 | 5180x2000x1840 wb=3110 | 280kW/380.7cv cont=9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X7 M50i | variant=CX61 ta=e1*2007/46*1952*06 | 5150x2000x1810 wb=3110 | 390kW/530.3cv cont=?kW | fuel=[Benzine] | compatível

### bmw-x6 — BMW X6 [ambiguo]

- Catálogo: 530 cv, HEV, dims {"lengthMm":4960,"widthMm":2004,"heightMm":1700,"wheelbaseMm":2975}
- Motivo: 128 famílias compatíveis (137 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%X6%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1195 linhas, 170 grupos)
  - ✅ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*00 | 4940x2000x1700 wb=2980 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*06 | 4940x2000x1700 wb=2980 | 245kW/333.1cv cont=?kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*01 | 4940x2000x1700 wb=2980 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*07 | 4940x2000x1700 wb=2980 | 245kW/333.1cv cont=?kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*05 | 4940x2000x1700 wb=2980 | 245kW/333.1cv cont=?kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*04 | 4940x2000x1700 wb=2980 | 245kW/333.1cv cont=?kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X6 M50I | variant=CY81 ta=e1*2007/46*2020*00 | 4940x2000x1700 wb=2980 | 390kW/530.3cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*02 | 4940x2000x1700 wb=2980 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X6 xDrive40i M Sport | variant=31EX ta=e1*2007/46*2020*09 | 4960x2000x1700 wb=2980 | 280kW/380.7cv cont=9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X6 XDRIVE35I | variant=KU21 ta=e1*2007/46*0412*16 | 4910x1990x1700 wb=2930 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X6 xDrive40i M Sport | variant=31EX ta=e1*2007/46*2020*10 | 4960x2000x1700 wb=2980 | 280kW/380.7cv cont=9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X6 XDRIVE40I M SPORT | variant=31EX ta=e1*2007/46*2020*12 | 4960x2000x1700 wb=2980 | 280kW/380.7cv cont=9kW | fuel=[Elektriciteit,Benzine] | compatível

### bmw-x6-m-models — BMW X6 M MODELS [conflito]

- Catálogo: 625 cv, HEV, dims {"lengthMm":4948,"widthMm":2019,"heightMm":1695,"wheelbaseMm":2972}
- Motivo: existem 174 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%X6%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1195 linhas, 174 grupos)
  - ❌ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*00 | 4940x2000x1700 wb=2980 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="X6 M MODELS" rdw="X6"
  - ❌ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*06 | 4940x2000x1700 wb=2980 | 245kW/333.1cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="X6 M MODELS" rdw="X6"
  - ❌ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*01 | 4940x2000x1700 wb=2980 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="X6 M MODELS" rdw="X6"
  - ❌ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*04 | 4940x2000x1700 wb=2980 | 245kW/333.1cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="X6 M MODELS" rdw="X6"
  - ❌ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*02 | 4940x2000x1700 wb=2980 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="X6 M MODELS" rdw="X6"
  - ❌ X6 M50I | variant=CY81 ta=e1*2007/46*2020*00 | 4940x2000x1700 wb=2980 | 390kW/530.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="X6 M MODELS" rdw="X6"
  - ❌ X6 M COMPETITION | variant=CY01 ta=e1*2007/46*2066*00 | 4940x2020x1690 wb=2970 | 460kW/625.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="X6 M MODELS" rdw="X6 M COMPETITION"
  - ❌ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*05 | 4940x2000x1700 wb=2980 | 245kW/333.1cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="X6 M MODELS" rdw="X6"
  - ❌ X6 XDRIVE40I | variant=CY61 ta=e1*2007/46*2020*07 | 4940x2000x1700 wb=2980 | 245kW/333.1cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="X6 M MODELS" rdw="X6"
  - ❌ X6 XDRIVE40I M SPORT | variant=31EX ta=e1*2007/46*2020*10 | 4960x2000x1700 wb=2980 | 280kW/380.7cv cont=9kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="X6 M MODELS" rdw="X6"
  - ❌ X6 xDrive40i M Sport | variant=31EX ta=e1*2007/46*2020*09 | 4960x2000x1700 wb=2980 | 280kW/380.7cv cont=9kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="X6 M MODELS" rdw="X6"
  - ❌ X6 XDRIVE40I M SPORT | variant=31EX ta=e1*2007/46*2020*08 | 4960x2000x1700 wb=2980 | 280kW/380.7cv cont=9kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="X6 M MODELS" rdw="X6"

### bmw-x3 — BMW X3 [ambiguo]

- Catálogo: 443 cv, HEV, dims {"lengthMm":4755,"widthMm":1920,"heightMm":1660,"wheelbaseMm":2865}
- Motivo: 208 famílias compatíveis (211 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%X3%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 234 grupos)
  - ✅ X3 30E XDRIVE | variant=65GP ta=e1*2018/858*00409*05 | 4760x1920x1660 wb=2870 | 140kW/190.3cv cont=57kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 XDRIVE30E | variant=TS11 ta=e1*2007/46*1797*10 | 4710x1890x1680 wb=2860 | 120kW/163.2cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*15 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*12 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 XDRIVE30E | variant=TS11 ta=e1*2007/46*1797*11 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 XDRIVE20I | variant=TR55 ta=e1*2007/46*1797*04 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*13 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 XDRIVE30E | variant=TS11 ta=e1*2007/46*1797*07 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*14 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 XDRIVE30E | variant=TS11 ta=e1*2007/46*1797*08 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*16 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 XDRIVE20I | variant=TR51 ta=e1*2007/46*1797*03 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=?kW | fuel=[Benzine] | compatível

### bmw-x3-m50 — BMW X3 M50 [ambiguo]

- Catálogo: 443 cv, HEV, dims {"lengthMm":4755,"widthMm":1920,"heightMm":1660,"wheelbaseMm":2865}
- Motivo: 194 famílias compatíveis (196 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%X3%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 230 grupos)
  - ✅ X3 XDRIVE30E | variant=TS11 ta=e1*2007/46*1797*10 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*15 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 xDrive30e | variant=TS11 ta=e1*2007/46*1797*11 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 xDrive30e | variant=61DP ta=e1*2007/46*1797*12 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 XDRIVE30E | variant=TS11 ta=e1*2007/46*1797*07 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 XDRIVE30E | variant=TS11 ta=e1*2007/46*1797*08 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 XDRIVE20I | variant=TR55 ta=e1*2007/46*1797*04 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*14 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*13 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X3 XDRIVE20I | variant=TY15 ta=e1*2007/46*1797*10 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X3 XDRIVE20I | variant=TR51 ta=e1*2007/46*1797*03 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X3 XDRIVE20I | variant=TY15 ta=e1*2007/46*1797*06 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=?kW | fuel=[Benzine] | compatível

### bmw-x2 — BMW X2 [ambiguo]

- Catálogo: 170 cv, HEV, dims {"lengthMm":4554,"widthMm":1845,"heightMm":1590,"wheelbaseMm":2692}
- Motivo: 94 famílias compatíveis (95 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%X2%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 99 grupos)
  - ✅ X2 SDRIVE20I | variant=21GM ta=e1*2018/858*00371*02 | 4550x1850x1590 wb=2690 | 115kW/156.4cv cont=9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ X2 SDRIVE20I | variant=YH31 ta=e1*2007/46*1824*02 | 4360x1820x1530 wb=2670 | 141kW/191.7cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X2 XDRIVE25E | variant=YN91 ta=e1*2007/46*1824*11 | 4360x1820x1510 wb=2670 | 92kW/125.1cv cont=28kW | fuel=[Benzine,Elektriciteit] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X2 SDRIVE20I | variant=YH31 ta=e1*2007/46*1824*03 | 4360x1820x1530 wb=2670 | 141kW/191.7cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X2 SDRIVE18I | variant=YH11 ta=e1*2007/46*1824*03 | 4360x1820x1530 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X2 SDRIVE20I | variant=YH31 ta=e1*2007/46*1824*06 | 4360x1820x1530 wb=2670 | 141kW/191.7cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X2 SDRIVE20I | variant=YH31 ta=e1*2007/46*1824*01 | 4360x1820x1530 wb=2670 | 141kW/191.7cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X2 SDRIVE20I | variant=YH31 ta=e1*2007/46*1824*05 | 4360x1820x1530 wb=2670 | 141kW/191.7cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X2 SDRIVE20I | variant=YH31 ta=e1*2007/46*1824*04 | 4360x1820x1530 wb=2670 | 141kW/191.7cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X2 XDRIVE25E | variant=YN91 ta=e1*2007/46*1824*09 | 4360x1820x1510 wb=2670 | 92kW/125.1cv cont=28kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X2 SDRIVE20I | variant=YH31 ta=e1*2007/46*1824*07 | 4360x1820x1530 wb=2670 | 141kW/191.7cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X2 XDRIVE25E | variant=YN91 ta=e1*2007/46*1824*14 | 4360x1820x1510 wb=2670 | 92kW/125.1cv cont=28kW | fuel=[Benzine,Elektriciteit] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)

### bmw-x1-m35i-xdrive-suv — BMW X1 M35I XDRIVE SUV [ambiguo]

- Catálogo: 136 cv, Petrol, dims {"lengthMm":4500,"widthMm":1845,"heightMm":1642,"wheelbaseMm":2692}
- Motivo: 11 famílias compatíveis (11 grupos); falta evidência para escolher variante única
- Query: `merk='BMW' AND handelsbenaming like '%X1%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 170 grupos)
  - ✅ X1 SDRIVE18I | variant=11EE ta=e1*2018/858*00153*05 | 4500x1850x1640 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ X1 SDRIVE18I | variant=HS11 ta=e1*2007/46*1676*01 | 4440x1820x1600 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X1 SDRIVE18I | variant=31AA ta=e1*2007/46*1676*12 | 4450x1820x1600 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X1 SDRIVE18I | variant=HS11 ta=e1*2007/46*1676*00 | 4440x1820x1600 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X1 SDRIVE18I | variant=JG11 ta=e1*2007/46*1676*04 | 4440x1820x1600 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X1 SDRIVE18I | variant=31AA ta=e1*2007/46*1676*11 | 4450x1820x1600 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X1 SDRIVE18I | variant=HS11 ta=e1*2007/46*0371*21 | 4440x1820x1600 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X1 SDRIVE18I | variant=HS11 ta=e1*2007/46*0371*23 | 4440x1820x1600 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X1 SDRIVE18I | variant=HS11 ta=e1*2007/46*0371*24 | 4440x1820x1600 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X1 SDRIVE18I | variant=31AA ta=e1*2007/46*1676*14 | 4450x1820x1600 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ X1 SDRIVE18I | variant=31AA ta=e1*2007/46*1676*13 | 4450x1820x1600 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)

### bmw-5-series-touring — BMW 5 SERIES TOURING [conflito]

- Catálogo: 197 cv, Diesel, dims {"lengthMm":5060,"widthMm":1900,"heightMm":1515,"wheelbaseMm":2995}
- Motivo: existem 795 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 795 grupos)
  - ❌ X1 XDRIVE25E | variant=21EF ta=e1*2018/858*00153*04 | 4500x1850x1630 wb=2690 | 100kW/136cv cont=60kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="X1"; motorização incompatível: catálogo=Diesel rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=197cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ R 1250 GS ADVENTURE | variant=0M11 ta=e1*168/2013*00071*03 | 2270x980x1520 wb=1500 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="R"; motorização incompatível: catálogo=Diesel rdw=[Benzine]; potência incompatível: catálogo=197cv rdw=136.0cv (100kW máx)
  - ❌ IX3 50 XDRIVE | variant=31HR ta=e1*2018/858*00579*01 | 4780x1900x1640 wb=2900 | 345kW/469.1cv cont=170kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="IX3"; motorização incompatível: catálogo=Diesel rdw=[Elektriciteit]; potência incompatível: catálogo=197cv rdw=469.1cv (345kW máx)
  - ❌ X5 xDrive45e | variant=TA61 ta=e1*2007/46*1918*14 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="X5"; motorização incompatível: catálogo=Diesel rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=197cv rdw=285.5cv (210kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE45E | variant=TA61 ta=e1*2007/46*1918*13 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="X5"; motorização incompatível: catálogo=Diesel rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=197cv rdw=285.5cv (210kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ R 1250 GS | variant=0M01 ta=e1*168/2013*00071*01 | 2210x900x1490 wb=1510 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="R"; motorização incompatível: catálogo=Diesel rdw=[Benzine]; potência incompatível: catálogo=197cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 530E | variant=21GV ta=e1*2018/858*00360*03 | 5060x1900x1520 wb=3000 | 140kW/190.3cv cont=57kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="530E"; motorização incompatível: catálogo=Diesel rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=197cv rdw=190.3cv (140kW máx)
  - ❌ X5 XDRIVE50E | variant=41EU ta=e1*2007/46*1918*20 | 4940x2000x1760 wb=2980 | 230kW/312.7cv cont=57kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="X5"; motorização incompatível: catálogo=Diesel rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=197cv rdw=312.7cv (230kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 225E XDRIVE ACTIVE TOURER | variant=21EA ta=e1*2018/858*00117*08 | 4390x1820x1570 wb=2670 | 100kW/136cv cont=60kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="225E"; motorização incompatível: catálogo=Diesel rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=197cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X1 xDrive25e | variant=71AB ta=e1*2007/46*1676*13 | 4450x1820x1580 wb=2670 | 92kW/125.1cv cont=28kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="X1"; motorização incompatível: catálogo=Diesel rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=197cv rdw=125.1cv (92kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE40E | variant=KT01 ta=e1*2007/46*0421*16 | 4890x1940x1760 wb=2930 | 180kW/244.7cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="X5"; motorização incompatível: catálogo=Diesel rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=197cv rdw=244.7cv (180kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ I4 M50 | variant=31AW ta=e1*2018/858*00122*05 | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="5 SERIES TOURING" rdw="I4"; motorização incompatível: catálogo=Diesel rdw=[Elektriciteit]; potência incompatível: catálogo=197cv rdw=543.8cv (400kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### bmw-m4-coupe — BMW M4 COUPE [conflito]

- Catálogo: 551 cv, Petrol, dims {"lengthMm":4801,"widthMm":1918,"heightMm":1399,"wheelbaseMm":2857}
- Motivo: existem 191 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%M4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (4527 linhas, 191 grupos)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*04 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 COUPE" rdw="Z4"; potência incompatível: catálogo=551cv rdw=339.9cv (250kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M440I XDRIVE | variant=11AW ta=e1*2018/858*00122*00 | 4780x1850x1440 wb=2860 | 275kW/373.9cv cont=?kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="M4 COUPE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=551cv rdw=373.9cv (275kW máx)
  - ❌ X3 M40I | variant=TS31 ta=e1*2007/46*1797*04 | 4720x1900x1680 wb=2860 | 260kW/353.5cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 COUPE" rdw="X3"; potência incompatível: catálogo=551cv rdw=353.5cv (260kW máx)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*01 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 COUPE" rdw="Z4"; potência incompatível: catálogo=551cv rdw=339.9cv (250kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*07 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 COUPE" rdw="Z4"; potência incompatível: catálogo=551cv rdw=339.9cv (250kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M4 Competition M xDrive | variant=31BA ta=e1*2018/858*00003*03 | 4790x1890x1400 wb=2860 | 375kW/509.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 COUPE" rdw="M4 COMPETITION M"; potência incompatível: catálogo=551cv rdw=509.9cv (375kW máx)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*03 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 COUPE" rdw="Z4"; potência incompatível: catálogo=551cv rdw=339.9cv (250kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*05 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 COUPE" rdw="Z4"; potência incompatível: catálogo=551cv rdw=339.9cv (250kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M440I XDRIVE | variant=61AT ta=e1*2007/46*2126*03 | 4770x1850x1390 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M4 COUPE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=551cv rdw=373.9cv (275kW máx)
  - ❌ X3 M40I | variant=TS31 ta=e1*2007/46*1797*03 | 4720x1900x1680 wb=2860 | 265kW/360.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 COUPE" rdw="X3"; potência incompatível: catálogo=551cv rdw=360.3cv (265kW máx)
  - ❌ X3 M40I | variant=TS31 ta=e1*2007/46*1797*02 | 4720x1900x1680 wb=2860 | 265kW/360.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 COUPE" rdw="X3"; potência incompatível: catálogo=551cv rdw=360.3cv (265kW máx)
  - ❌ X3 M40I | variant=TS31 ta=e1*2007/46*1797*01 | 4720x1900x1680 wb=2860 | 265kW/360.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 COUPE" rdw="X3"; potência incompatível: catálogo=551cv rdw=360.3cv (265kW máx)

### bmw-4-series-gran-coupe — BMW 4 SERIES GRAN COUPE [conflito]

- Catálogo: 245 cv, Petrol, dims {"lengthMm":4783,"widthMm":1852,"heightMm":1442,"wheelbaseMm":2856}
- Motivo: existem 812 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 812 grupos)
  - ❌ I4 EDRIVE40 | variant=71AW ta=e1*2018/858*00122*05 | 4780x1850x1450 wb=2860 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES GRAN COUPE" rdw="I4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=245cv rdw=339.9cv (250kW máx)
  - ❌ X5 xDrive45e | variant=TA61 ta=e1*2007/46*1918*14 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES GRAN COUPE" rdw="X5"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=245cv rdw=285.5cv (210kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE45E | variant=TA61 ta=e1*2007/46*1918*13 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES GRAN COUPE" rdw="X5"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=245cv rdw=285.5cv (210kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE40E | variant=KT01 ta=e1*2007/46*0421*16 | 4890x1940x1760 wb=2930 | 180kW/244.7cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES GRAN COUPE" rdw="X5"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE45E | variant=TA61 ta=e1*2007/46*1918*09 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="4 SERIES GRAN COUPE" rdw="X5"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=245cv rdw=285.5cv (210kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ IX3 40 | variant=11HR ta=e1*2018/858*00579*03 | 4780x1900x1640 wb=2900 | 235kW/319.5cv cont=110kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES GRAN COUPE" rdw="IX3"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=245cv rdw=319.5cv (235kW máx)
  - ❌ I4 M50 | variant=31AW ta=e1*2018/858*00122*05 | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES GRAN COUPE" rdw="I4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=245cv rdw=543.8cv (400kW máx)
  - ❌ X5 xDrive45e | variant=TA61 ta=e1*2007/46*1918*08 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES GRAN COUPE" rdw="X5"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=245cv rdw=285.5cv (210kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ IX XDRIVE40 | variant=11CF ta=e1*2018/858*00109*02 | 4950x1970x1700 wb=3000 | 240kW/326.3cv cont=102kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES GRAN COUPE" rdw="IX"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=245cv rdw=326.3cv (240kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE45E | variant=TA61 ta=e1*2007/46*1918*10 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="4 SERIES GRAN COUPE" rdw="X5"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=245cv rdw=285.5cv (210kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ I5 EDRIVE40 | variant=31FK ta=e1*2018/858*00317*00 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES GRAN COUPE" rdw="I5"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=245cv rdw=339.9cv (250kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ I4 EDRIVE35 | variant=11HD ta=e1*2018/858*00122*08 | 4780x1850x1450 wb=2860 | 210kW/285.5cv cont=80kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES GRAN COUPE" rdw="I4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=245cv rdw=285.5cv (210kW máx)

### bmw-m440i-xdrive-gran-coupe — BMW M440I XDRIVE GRAN COUPE [conflito]

- Catálogo: 184 cv, Petrol, dims {"lengthMm":4783,"widthMm":1852,"heightMm":1442,"wheelbaseMm":2856}
- Motivo: existem 41 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%M440I%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (835 linhas, 41 grupos)
  - ❌ M440I XDRIVE | variant=11AW ta=e1*2018/858*00122*00 | 4780x1850x1440 wb=2860 | 275kW/373.9cv cont=?kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="M440I COUPE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=184cv rdw=373.9cv (275kW máx)
  - ❌ M440I XDRIVE | variant=61AT ta=e1*2007/46*2126*03 | 4770x1850x1390 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M440I COUPE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=184cv rdw=373.9cv (275kW máx)
  - ❌ M440I XDRIVE | variant=11AR ta=e1*2007/46*2126*01 | 4770x1850x1390 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M440I COUPE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=184cv rdw=373.9cv (275kW máx)
  - ❌ M440I XDRIVE | variant=61AT ta=e1*2007/46*2126*05 | 4770x1850x1390 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M440I COUPE" rdw="M440I"; potência incompatível: catálogo=184cv rdw=373.9cv (275kW máx)
  - ❌ M440I XDRIVE | variant=11AR ta=e1*2007/46*2126*00 | 4770x1850x1390 wb=2850 | 275kW/373.9cv cont=275kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="M440I COUPE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=184cv rdw=373.9cv (275kW máx)
  - ❌ M440I XDRIVE | variant=61AT ta=e1*2007/46*2126*04 | 4770x1850x1390 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M440I COUPE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=184cv rdw=373.9cv (275kW máx)
  - ❌ M440I XDRIVE | variant=61AT ta=e1*2007/46*2126*06 | 4770x1850x1390 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M440I COUPE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=184cv rdw=373.9cv (275kW máx)
  - ❌ M440I XDRIVE | variant=61FP ta=e1*2007/46*2126*09 | 4770x1850x1390 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M440I COUPE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=184cv rdw=373.9cv (275kW máx)
  - ❌ M440I XDRIVE | variant=11AR ta=e1*2007/46*2126*02 | 4770x1850x1390 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M440I COUPE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=184cv rdw=373.9cv (275kW máx)
  - ❌ M440I XDRIVE | variant=71DB ta=e1*2007/46*2126*13 | 4770x1850x1390 wb=2850 | 280kW/380.7cv cont=9kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M440I COUPE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=184cv rdw=380.7cv (280kW máx)
  - ❌ M440I XDRIVE | variant=61AT ta=e1*2007/46*2126*07 | 4770x1850x1390 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M440I COUPE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=184cv rdw=373.9cv (275kW máx)
  - ❌ M440I XDRIVE | variant=61AT ta=e1*2007/46*2126*01 | 4770x1850x1390 wb=2850 | 275kW/373.9cv cont=275kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="M440I COUPE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=184cv rdw=373.9cv (275kW máx)

### bmw-4-series-convertible — BMW 4 SERIES CONVERTIBLE [conflito]

- Catálogo: 392 cv, HEV, dims {"lengthMm":4770,"widthMm":1852,"heightMm":1394,"wheelbaseMm":2851}
- Motivo: existem 834 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 834 grupos)
  - ❌ I4 EDRIVE40 | variant=71AW ta=e1*2018/858*00122*06 | 4780x1850x1450 wb=2860 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES CONVERTIBLE" rdw="I4"
  - ❌ X5 xDrive45e | variant=TA61 ta=e1*2007/46*1918*14 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES CONVERTIBLE" rdw="X5"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 xDrive45e | variant=TA61 ta=e1*2007/46*1918*13 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES CONVERTIBLE" rdw="X5"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE40E | variant=KT01 ta=e1*2007/46*0421*16 | 4890x1940x1760 wb=2930 | 180kW/244.7cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES CONVERTIBLE" rdw="X5"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ IX3 40 | variant=11HR ta=e1*2018/858*00579*03 | 4780x1900x1640 wb=2900 | 235kW/319.5cv cont=110kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES CONVERTIBLE" rdw="IX3"
  - ❌ X5 XDRIVE45E | variant=TA61 ta=e1*2007/46*1918*09 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES CONVERTIBLE" rdw="X5"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ I4 M50 | variant=31AW ta=e1*2018/858*00122*04 | 4780x1850x1450 wb=2860 | 400kW/543.8cv cont=125kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES CONVERTIBLE" rdw="I4"
  - ❌ IX XDRIVE40 | variant=11CF ta=e1*2018/858*00109*01 | 4950x1970x1700 wb=3000 | 240kW/326.3cv cont=102kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES CONVERTIBLE" rdw="IX"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE45E | variant=TA61 ta=e1*2007/46*1918*08 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES CONVERTIBLE" rdw="X5"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X5 XDRIVE45E | variant=TA61 ta=e1*2007/46*1918*10 | 4920x2000x1750 wb=2980 | 210kW/285.5cv cont=55kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="4 SERIES CONVERTIBLE" rdw="X5"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ I5 EDRIVE40 | variant=31FK ta=e1*2018/858*00317*01 | 5060x1900x1520 wb=3000 | 250kW/339.9cv cont=105kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES CONVERTIBLE" rdw="I5"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ I4 EDRIVE35 | variant=41AW ta=e1*2018/858*00122*06 | 4780x1850x1450 wb=2860 | 210kW/285.5cv cont=80kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 SERIES CONVERTIBLE" rdw="I4"

### bmw-m4-convertible — BMW M4 CONVERTIBLE [conflito]

- Catálogo: 530 cv, Petrol, dims {"lengthMm":4801,"widthMm":1887,"heightMm":1399,"wheelbaseMm":2857}
- Motivo: existem 188 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%M4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (4527 linhas, 188 grupos)
  - ❌ M440I XDRIVE | variant=11AW ta=e1*2018/858*00122*00 | 4780x1850x1440 wb=2860 | 275kW/373.9cv cont=?kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="M4 CONVERTIBLE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*01 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 CONVERTIBLE" rdw="Z4"; potência incompatível: catálogo=530cv rdw=339.9cv (250kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z4 M40i | variant=HF51 ta=e1*2007/46*1949*04 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 CONVERTIBLE" rdw="Z4"; potência incompatível: catálogo=530cv rdw=339.9cv (250kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*07 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 CONVERTIBLE" rdw="Z4"; potência incompatível: catálogo=530cv rdw=339.9cv (250kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X3 M40I | variant=TS31 ta=e1*2007/46*1797*04 | 4720x1900x1680 wb=2860 | 260kW/353.5cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 CONVERTIBLE" rdw="X3"; potência incompatível: catálogo=530cv rdw=353.5cv (260kW máx)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*03 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 CONVERTIBLE" rdw="Z4"; potência incompatível: catálogo=530cv rdw=339.9cv (250kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M4 COMPETITION M XDRIVE | variant=31BA ta=e1*2018/858*00003*03 | 4790x1890x1400 wb=2860 | 375kW/509.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 CONVERTIBLE" rdw="M4 COMPETITION M"; potência incompatível: catálogo=530cv rdw=509.9cv (375kW máx)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*05 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 CONVERTIBLE" rdw="Z4"; potência incompatível: catálogo=530cv rdw=339.9cv (250kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M440i xDrive | variant=61AT ta=e1*2007/46*2126*03 | 4770x1850x1390 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M4 CONVERTIBLE" rdw="M440I"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ X3 M40I | variant=TS31 ta=e1*2007/46*1797*02 | 4720x1900x1680 wb=2860 | 265kW/360.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 CONVERTIBLE" rdw="X3"; potência incompatível: catálogo=530cv rdw=360.3cv (265kW máx)
  - ❌ X3 M40I | variant=TS31 ta=e1*2007/46*1797*03 | 4720x1900x1680 wb=2860 | 265kW/360.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 CONVERTIBLE" rdw="X3"; potência incompatível: catálogo=530cv rdw=360.3cv (265kW máx)
  - ❌ X3 M40I | variant=TS31 ta=e1*2007/46*1797*01 | 4720x1900x1680 wb=2860 | 265kW/360.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M4 CONVERTIBLE" rdw="X3"; potência incompatível: catálogo=530cv rdw=360.3cv (265kW máx)

### bmw-serie-3-berlina — BMW SERIE 3 BERLINA [conflito]

- Catálogo: 211 cv, Petrol, dims {"lengthMm":4765,"widthMm":1850,"heightMm":1455,"wheelbaseMm":2860}
- Motivo: existem 616 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%SERIE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1823 linhas, 616 grupos)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2001/116*0287*16 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=211cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*00 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=211cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM31 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 150kW/203.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="Z SERIES"; potência incompatível: catálogo=211cv rdw=203.9cv (150kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UE31 ta=e1*2001/116*0287*15 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=211cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*01 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=211cv rdw=140.0cv (103kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=2R11 ta=e1*2007/46*0283*14 | 4330x1770x1420 wb=2690 | 80kW/108.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=211cv rdw=108.8cv (80kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*02 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=211cv rdw=140.0cv (103kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*02 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=211cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM71 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="Z SERIES"; potência incompatível: catálogo=211cv rdw=305.9cv (225kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=1A11 ta=e1*2007/46*0283*08 | 4320x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=211cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*07 | 4320x1800x1430 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=211cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=1A11 ta=e1*2007/46*0283*12 | 4320x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE" rdw="1 SERIES"; potência incompatível: catálogo=211cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### bmw-m3-berlina — BMW M3 BERLINA [conflito]

- Catálogo: 530 cv, Petrol, dims {"lengthMm":4801,"widthMm":1903,"heightMm":1438,"wheelbaseMm":2857}
- Motivo: existem 179 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%M3%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2711 linhas, 179 grupos)
  - ❌ M3 COMPETITION M XDRIVE | variant=11GB ta=e1*2018/858*00003*06 | 4800x1900x1450 wb=2860 | 375kW/509.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 BERLINA" rdw="M3 COMPETITION M"; potência incompatível: catálogo=530cv rdw=509.9cv (375kW máx)
  - ❌ M3 COMPETITION M XDRIVE | variant=41AY ta=e1*2018/858*00003*07 | 4790x1900x1430 wb=2860 | 375kW/509.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 BERLINA" rdw="M3 COMPETITION M"; potência incompatível: catálogo=530cv rdw=509.9cv (375kW máx)
  - ❌ M3 COMPETITION | variant=31AY ta=e1*2018/858*00003*00 | 4790x1900x1430 wb=2860 | 375kW/509.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 BERLINA" rdw="M3 COMPETITION"; potência incompatível: catálogo=530cv rdw=509.9cv (375kW máx)
  - ❌ M340I XDRIVE | variant=6N11 ta=e1*2007/46*2017*01 | 4710x1830x1440 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 BERLINA" rdw="M340I"; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ M340I XDRIVE | variant=5U91 ta=e1*2007/46*1947*02 | 4710x1830x1440 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 BERLINA" rdw="M340I"; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ M3 COMPETITION M XDRIVE | variant=21GB ta=e1*2018/858*00003*08 | 4800x1900x1450 wb=2860 | 390kW/530.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 BERLINA" rdw="M3 COMPETITION M"
  - ❌ M340i xDrive | variant=6N11 ta=e1*2007/46*2017*06 | 4710x1830x1440 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M3 BERLINA" rdw="M340I"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ M340I XDRIVE | variant=5U91 ta=e1*2007/46*1947*03 | 4710x1830x1440 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 BERLINA" rdw="M340I"; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ M340I XDRIVE | variant=6N11 ta=e1*2007/46*2017*02 | 4710x1830x1440 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 BERLINA" rdw="M340I"; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ M340i xDrive | variant=6N11 ta=e1*2007/46*2017*03 | 4710x1830x1440 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 BERLINA" rdw="M340I"; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ X2 M35I | variant=YN11 ta=e1*2007/46*1824*06 | 4360x1820x1530 wb=2670 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 BERLINA" rdw="X2"; potência incompatível: catálogo=530cv rdw=305.9cv (225kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X1 M35I XDRIVE | variant=11EF ta=e1*2018/858*00153*04 | 4510x1850x1620 wb=2690 | 221kW/300.5cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 BERLINA" rdw="X1"; potência incompatível: catálogo=530cv rdw=300.5cv (221kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### bmw-3-series-touring — BMW 3 SERIES TOURING [conflito]

- Catálogo: 245 cv, Petrol, dims {"lengthMm":4713,"widthMm":1827,"heightMm":1445,"wheelbaseMm":2851}
- Motivo: existem 1025 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%3%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 1025 grupos)
  - ❌ X3 30E XDRIVE | variant=65GP ta=e1*2018/858*00409*06 | 4760x1920x1660 wb=2870 | 140kW/190.3cv cont=57kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="3 SERIES TOURING" rdw="X3"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=245cv rdw=190.3cv (140kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ IX1 XDRIVE30 | variant=61EF ta=e1*2018/858*00153*02 | 4500x1850x1620 wb=2690 | 200kW/271.9cv cont=94kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="3 SERIES TOURING" rdw="IX1"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=245cv rdw=271.9cv (200kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ IX3 50 XDRIVE | variant=31HR ta=e1*2018/858*00579*03 | 4780x1900x1640 wb=2900 | 345kW/469.1cv cont=170kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="3 SERIES TOURING" rdw="IX3"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=245cv rdw=469.1cv (345kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ R 1300 GS | variant=0M21 ta=e1*168/2013*00326*01 | 2210x1000x1380 wb=1520 | 107kW/145.5cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="3 SERIES TOURING" rdw="R"; potência incompatível: catálogo=245cv rdw=145.5cv (107kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X1 xDrive30e | variant=31EF ta=e1*2018/858*00153*06 | 4500x1850x1630 wb=2690 | 130kW/176.8cv cont=60kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="3 SERIES TOURING" rdw="X1"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=245cv rdw=176.8cv (130kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 530E | variant=21GV ta=e1*2018/858*00360*06 | 5060x1900x1520 wb=3000 | 140kW/190.3cv cont=57kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="3 SERIES TOURING" rdw="530E"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=245cv rdw=190.3cv (140kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ IX3 | variant=7X41 ta=e1*2007/46*2130*00 | 4730x1890x1670 wb=2860 | 210kW/285.5cv cont=80kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="3 SERIES TOURING" rdw="IX3"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=245cv rdw=285.5cv (210kW máx)
  - ❌ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*15 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="3 SERIES TOURING" rdw="X3"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=245cv rdw=183.5cv (135kW máx)
  - ❌ IX3 40 | variant=11HR ta=e1*2018/858*00579*03 | 4780x1900x1640 wb=2900 | 235kW/319.5cv cont=110kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="3 SERIES TOURING" rdw="IX3"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=245cv rdw=319.5cv (235kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ X3 XDRIVE30E | variant=61DP ta=e1*2007/46*1797*12 | 4710x1890x1680 wb=2860 | 135kW/183.5cv cont=55kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="3 SERIES TOURING" rdw="X3"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=245cv rdw=183.5cv (135kW máx)
  - ❌ R 1300 GS ADVENTURE | variant=0M31 ta=e1*168/2013*00326*02 | 2210x1000x1560 wb=1510 | 107kW/145.5cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="3 SERIES TOURING" rdw="R"; potência incompatível: catálogo=245cv rdw=145.5cv (107kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ IX3 | variant=41DU ta=e1*2007/46*2130*04 | 4730x1890x1670 wb=2860 | 210kW/285.5cv cont=80kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="3 SERIES TOURING" rdw="IX3"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=245cv rdw=285.5cv (210kW máx)

### bmw-m3-touring — BMW M3 TOURING [conflito]

- Catálogo: 530 cv, Petrol, dims {"lengthMm":4801,"widthMm":1903,"heightMm":1446,"wheelbaseMm":2857}
- Motivo: existem 179 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%M3%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2711 linhas, 179 grupos)
  - ❌ M3 COMPETITION M XDRIVE | variant=11GB ta=e1*2018/858*00003*06 | 4800x1900x1450 wb=2860 | 375kW/509.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 TOURING" rdw="M3 COMPETITION M"; potência incompatível: catálogo=530cv rdw=509.9cv (375kW máx)
  - ❌ M3 COMPETITION M XDRIVE | variant=41AY ta=e1*2018/858*00003*01 | 4790x1900x1430 wb=2860 | 375kW/509.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 TOURING" rdw="M3 COMPETITION M"; potência incompatível: catálogo=530cv rdw=509.9cv (375kW máx)
  - ❌ M3 COMPETITION | variant=31AY ta=e1*2018/858*00003*00 | 4790x1900x1430 wb=2860 | 375kW/509.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 TOURING" rdw="M3 COMPETITION"; potência incompatível: catálogo=530cv rdw=509.9cv (375kW máx)
  - ❌ M340I XDRIVE | variant=6N11 ta=e1*2007/46*2017*01 | 4710x1830x1440 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 TOURING" rdw="M340I"; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ M340I XDRIVE | variant=5U91 ta=e1*2007/46*1947*02 | 4710x1830x1440 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 TOURING" rdw="M340I"; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ M340i xDrive | variant=6N11 ta=e1*2007/46*2017*06 | 4710x1830x1440 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="M3 TOURING" rdw="M340I"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ M340I XDRIVE | variant=6N11 ta=e1*2007/46*2017*02 | 4710x1830x1440 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 TOURING" rdw="M340I"; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ M3 COMPETITION M XDRIVE | variant=21GB ta=e1*2018/858*00003*10 | 4800x1900x1450 wb=2860 | 390kW/530.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 TOURING" rdw="M3 COMPETITION M"
  - ❌ M340I XDRIVE | variant=5U91 ta=e1*2007/46*1947*03 | 4710x1830x1440 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 TOURING" rdw="M340I"; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ M340I XDRIVE | variant=6N11 ta=e1*2007/46*2017*04 | 4710x1830x1440 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 TOURING" rdw="M340I"; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ M340i xDrive | variant=6N11 ta=e1*2007/46*2017*03 | 4710x1830x1440 wb=2850 | 275kW/373.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 TOURING" rdw="M340I"; potência incompatível: catálogo=530cv rdw=373.9cv (275kW máx)
  - ❌ X1 M35I XDRIVE | variant=11EF ta=e1*2018/858*00153*04 | 4510x1850x1620 wb=2690 | 221kW/300.5cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M3 TOURING" rdw="X1"; potência incompatível: catálogo=530cv rdw=300.5cv (221kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### bmw-serie-2-coupe — BMW SERIE 2 COUPE [conflito]

- Catálogo: 156 cv, Petrol, dims {"lengthMm":4537,"widthMm":1838,"heightMm":1390,"wheelbaseMm":2741}
- Motivo: existem 609 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%SERIE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1823 linhas, 609 grupos)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*00 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE COUPE" rdw="1 SERIES"; potência incompatível: catálogo=156cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2001/116*0287*16 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE COUPE" rdw="1 SERIES"; potência incompatível: catálogo=156cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*01 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE COUPE" rdw="1 SERIES"; potência incompatível: catálogo=156cv rdw=140.0cv (103kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UE31 ta=e1*2001/116*0287*15 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE COUPE" rdw="1 SERIES"; potência incompatível: catálogo=156cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z SERIES | variant=LM31 ta=e1*2001/116*0499*00 | 4240x1790x1290 wb=2500 | 150kW/203.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE COUPE" rdw="Z SERIES"; potência incompatível: catálogo=156cv rdw=203.9cv (150kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=7K31 ta=e1*2007/46*2018*02 | 4320x1800x1430 wb=2670 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE COUPE" rdw="1 SERIES"; potência incompatível: catálogo=156cv rdw=140.0cv (103kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=2R11 ta=e1*2007/46*0283*14 | 4330x1770x1420 wb=2690 | 80kW/108.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE COUPE" rdw="1 SERIES"; potência incompatível: catálogo=156cv rdw=108.8cv (80kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UH31 ta=e1*2007/46*0283*02 | 4240x1750x1420 wb=2660 | 90kW/122.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE COUPE" rdw="1 SERIES"; potência incompatível: catálogo=156cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=UE51 ta=e1*2007/46*0283*00 | 4240x1750x1420 wb=2660 | 105kW/142.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE COUPE" rdw="1 SERIES"; potência incompatível: catálogo=156cv rdw=142.8cv (105kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=1R51 ta=e1*2007/46*0283*18 | 4330x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE COUPE" rdw="1 SERIES"; potência incompatível: catálogo=156cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=1A11 ta=e1*2007/46*0283*12 | 4320x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE COUPE" rdw="1 SERIES"; potência incompatível: catálogo=156cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 1 SERIES | variant=1R51 ta=e1*2007/46*0283*20 | 4330x1770x1420 wb=2690 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SERIE COUPE" rdw="1 SERIES"; potência incompatível: catálogo=156cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### bmw-m2-coupe — BMW M2 COUPE [conflito]

- Catálogo: 480 cv, Petrol, dims {"lengthMm":4580,"widthMm":1887,"heightMm":1404,"wheelbaseMm":2747}
- Motivo: existem 94 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%M2%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1397 linhas, 94 grupos)
  - ❌ M240I XDRIVE | variant=51CM ta=e1*2018/858*00123*02 | 4550x1840x1400 wb=2740 | 275kW/373.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M2 COUPE" rdw="M240I"; potência incompatível: catálogo=480cv rdw=373.9cv (275kW máx)
  - ❌ M2 | variant=11DM ta=e1*2018/858*00211*01 | 4580x1890x1400 wb=2750 | 338kW/459.6cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M2 COUPE" rdw="M2"; potência incompatível: catálogo=480cv rdw=459.6cv (338kW máx)
  - ❌ M2 | variant=1J51 ta=e1*2007/46*0377*13 | 4470x1850x1410 wb=2690 | 272kW/369.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M2 COUPE" rdw="M2"; potência incompatível: catálogo=480cv rdw=369.8cv (272kW máx)
  - ❌ M2 COMPETITION | variant=2U71 ta=e1*2007/46*0377*17 | 4460x1850x1410 wb=2690 | 302kW/410.6cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M2 COUPE" rdw="M2 COMPETITION"; potência incompatível: catálogo=480cv rdw=410.6cv (302kW máx)
  - ❌ M2 COMPETITION | variant=2U71 ta=e1*2007/46*0377*18 | 4460x1870x1410 wb=2690 | 302kW/410.6cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M2 COUPE" rdw="M2 COMPETITION"; potência incompatível: catálogo=480cv rdw=410.6cv (302kW máx)
  - ❌ M2 | variant=1H91 ta=e1*2007/46*0377*11 | 4470x1850x1410 wb=2690 | 272kW/369.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M2 COUPE" rdw="M2"; potência incompatível: catálogo=480cv rdw=369.8cv (272kW máx)
  - ❌ M2 | variant=1H91 ta=e1*2007/46*0377*12 | 4470x1850x1410 wb=2690 | 272kW/369.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M2 COUPE" rdw="M2"; potência incompatível: catálogo=480cv rdw=369.8cv (272kW máx)
  - ❌ M235I XDRIVE | variant=11AL ta=e1*2007/46*2064*00 | 4530x1800x1420 wb=2670 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M2 COUPE" rdw="M235I"; potência incompatível: catálogo=480cv rdw=305.9cv (225kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M2 CS | variant=1J31 ta=e1*2007/46*0377*18 | 4460x1870x1410 wb=2690 | 331kW/450cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M2 COUPE" rdw="M2 CS"; potência incompatível: catálogo=480cv rdw=450.0cv (331kW máx)
  - ❌ M2 COMPETITION | variant=2U71 ta=e1*2007/46*0377*15 | 4460x1850x1410 wb=2690 | 302kW/410.6cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M2 COUPE" rdw="M2 COMPETITION"; potência incompatível: catálogo=480cv rdw=410.6cv (302kW máx)
  - ❌ M2 COMPETITION | variant=2U71 ta=e1*2007/46*0377*16 | 4460x1850x1410 wb=2690 | 302kW/410.6cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M2 COUPE" rdw="M2 COMPETITION"; potência incompatível: catálogo=480cv rdw=410.6cv (302kW máx)
  - ❌ M2 | variant=1J51 ta=e1*2007/46*0377*14 | 4470x1850x1410 wb=2690 | 272kW/369.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M2 COUPE" rdw="M2"; potência incompatível: catálogo=480cv rdw=369.8cv (272kW máx)

### bmw-2-series-gran-coupe — BMW 2 SERIES GRAN COUPE [conflito]

- Catálogo: 170 cv, HEV, dims {"lengthMm":4546,"widthMm":1800,"heightMm":1445,"wheelbaseMm":2670}
- Motivo: existem 916 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%2%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 916 grupos)
  - ❌ X1 XDRIVE25E | variant=21EF ta=e1*2018/858*00153*04 | 4500x1850x1630 wb=2690 | 100kW/136cv cont=60kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="2 SERIES GRAN COUPE" rdw="X1"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ IX1 EDRIVE20 | variant=71EG ta=e1*2018/858*00153*06 | 4500x1850x1620 wb=2690 | 150kW/203.9cv cont=68kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="2 SERIES GRAN COUPE" rdw="IX1"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 120 | variant=81GE ta=e1*2018/858*00397*01 | 4360x1800x1460 wb=2670 | 115kW/156.4cv cont=9kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="2 SERIES GRAN COUPE" rdw="120"
  - ❌ IX1 EDRIVE20 | variant=11HM ta=e1*2018/858*00153*10 | 4500x1850x1620 wb=2690 | 150kW/203.9cv cont=68kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="2 SERIES GRAN COUPE" rdw="IX1"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ R 1250 GS Adventure | variant=0M11 ta=e1*168/2013*00071*03 | 2270x980x1520 wb=1500 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="2 SERIES GRAN COUPE" rdw="R"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ R 1250 GS | variant=0M01 ta=e1*168/2013*00071*01 | 2210x900x1490 wb=1510 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="2 SERIES GRAN COUPE" rdw="R"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ IX2 EDRIVE20 | variant=51GM ta=e1*2018/858*00371*02 | 4550x1850x1560 wb=2690 | 150kW/203.9cv cont=68kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="2 SERIES GRAN COUPE" rdw="IX2"
  - ❌ X1 xDrive25e | variant=71AB ta=e1*2007/46*1676*13 | 4450x1820x1580 wb=2670 | 92kW/125.1cv cont=28kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="2 SERIES GRAN COUPE" rdw="X1"
  - ❌ R 1250 GS ADVENTURE | variant=0J51 ta=e1*168/2013*00071*00 | 2270x980x1520 wb=1520 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="2 SERIES GRAN COUPE" rdw="R"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 220 | variant=31GH ta=e1*2018/858*00397*02 | 4550x1800x1450 wb=2670 | 115kW/156.4cv cont=9kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="2 SERIES GRAN COUPE" rdw="220"
  - ❌ X1 xDrive25e | variant=71AB ta=e1*2007/46*1676*11 | 4450x1820x1580 wb=2670 | 92kW/125.1cv cont=28kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="2 SERIES GRAN COUPE" rdw="X1"
  - ❌ 225E XDRIVE ACTIVE TOURER | variant=21EA ta=e1*2018/858*00117*08 | 4390x1820x1570 wb=2670 | 100kW/136cv cont=60kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="2 SERIES GRAN COUPE" rdw="225E"

### bmw-m235-xdrive-gran-coupe — BMW M235 XDRIVE GRAN COUPE [conflito]

- Catálogo: 300 cv, Petrol, dims {"lengthMm":4546,"widthMm":1800,"heightMm":1445,"wheelbaseMm":2670}
- Motivo: existem 31 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%M235%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (302 linhas, 31 grupos)
  - ❌ M235I XDRIVE | variant=11AL ta=e1*2007/46*2064*00 | 4530x1800x1420 wb=2670 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M235 COUPE" rdw="M235I"; potência incompatível: catálogo=300cv rdw=305.9cv (225kW máx)
  - ❌ M235I | variant=1M11 ta=e1*2007/46*0277*13 | 4450x1770x1400 wb=2690 | 240kW/326.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M235 COUPE" rdw="M235I"; potência incompatível: catálogo=300cv rdw=326.3cv (240kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M235 XDRIVE | variant=31GG ta=e1*2018/858*00397*02 | 4550x1800x1450 wb=2670 | 221kW/300.5cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M235 COUPE" rdw="M235"
  - ❌ M235I XDRIVE | variant=11AL ta=e1*2007/46*2064*02 | 4530x1800x1420 wb=2670 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M235 COUPE" rdw="M235I"; potência incompatível: catálogo=300cv rdw=305.9cv (225kW máx)
  - ❌ M235I | variant=1J71 ta=e1*2007/46*0277*13 | 4450x1770x1410 wb=2690 | 240kW/326.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M235 COUPE" rdw="M235I"; potência incompatível: catálogo=300cv rdw=326.3cv (240kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M235I | variant=1J71 ta=e1*2007/46*0277*09 | 4450x1770x1410 wb=2690 | 240kW/326.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M235 COUPE" rdw="M235I"; potência incompatível: catálogo=300cv rdw=326.3cv (240kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M235I XDRIVE | variant=1M51 ta=e1*2007/46*0277*13 | 4450x1770x1400 wb=2690 | 240kW/326.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M235 COUPE" rdw="M235I"; potência incompatível: catálogo=300cv rdw=326.3cv (240kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M235I XDRIVE | variant=11AL ta=e1*2007/46*2064*03 | 4530x1800x1420 wb=2670 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M235 COUPE" rdw="M235I"; potência incompatível: catálogo=300cv rdw=305.9cv (225kW máx)
  - ❌ M235I XDRIVE | variant=11AL ta=e1*2007/46*2064*01 | 4530x1800x1420 wb=2670 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M235 COUPE" rdw="M235I"; potência incompatível: catálogo=300cv rdw=305.9cv (225kW máx)
  - ❌ M235I | variant=1M11 ta=e1*2007/46*0277*12 | 4450x1770x1400 wb=2690 | 240kW/326.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M235 COUPE" rdw="M235I"; potência incompatível: catálogo=300cv rdw=326.3cv (240kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ M235I XDRIVE | variant=11AL ta=e1*2007/46*2064*07 | 4530x1800x1420 wb=2670 | 225kW/305.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M235 COUPE" rdw="M235I"; potência incompatível: catálogo=300cv rdw=305.9cv (225kW máx)
  - ❌ M235I | variant=1M11 ta=e1*2007/46*0277*11 | 4450x1770x1400 wb=2690 | 240kW/326.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="M235 COUPE" rdw="M235I"; potência incompatível: catálogo=300cv rdw=326.3cv (240kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### bmw-z4-roadster — BMW Z4 ROADSTER [conflito]

- Catálogo: 197 cv, Petrol, dims {"lengthMm":4324,"widthMm":1864,"heightMm":1304,"wheelbaseMm":2470}
- Motivo: existem 122 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='BMW' AND handelsbenaming like '%Z4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (3744 linhas, 122 grupos)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*04 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="Z4 ROADSTER" rdw="Z4"; potência incompatível: catálogo=197cv rdw=339.9cv (250kW máx)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*07 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="Z4 ROADSTER" rdw="Z4"; potência incompatível: catálogo=197cv rdw=339.9cv (250kW máx)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*01 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="Z4 ROADSTER" rdw="Z4"; potência incompatível: catálogo=197cv rdw=339.9cv (250kW máx)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*03 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="Z4 ROADSTER" rdw="Z4"; potência incompatível: catálogo=197cv rdw=339.9cv (250kW máx)
  - ❌ Z4 M40I | variant=HF51 ta=e1*2007/46*1949*05 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="Z4 ROADSTER" rdw="Z4"; potência incompatível: catálogo=197cv rdw=339.9cv (250kW máx)
  - ❌ Z4 SDRIVE20I | variant=HF11 ta=e1*2007/46*1949*07 | 4320x1860x1300 wb=2470 | 145kW/197.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="Z4 ROADSTER" rdw="Z4"
  - ❌ Z4 SDRIVE20I | variant=HF11 ta=e1*2007/46*1949*03 | 4320x1860x1300 wb=2470 | 145kW/197.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="Z4 ROADSTER" rdw="Z4"
  - ❌ Z4 SDRIVE20I | variant=HF11 ta=e1*2007/46*1949*04 | 4320x1860x1300 wb=2470 | 145kW/197.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="Z4 ROADSTER" rdw="Z4"
  - ❌ Z4 SDRIVE 23I | variant=LM31 ta=e1*2007/46*0373*02 | 4240x1790x1290 wb=2500 | 150kW/203.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="Z4 ROADSTER" rdw="Z4"; potência incompatível: catálogo=197cv rdw=203.9cv (150kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ Z4 SDRIVE30I | variant=HF31 ta=e1*2007/46*1949*01 | 4320x1860x1300 wb=2470 | 190kW/258.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="Z4 ROADSTER" rdw="Z4"; potência incompatível: catálogo=197cv rdw=258.3cv (190kW máx)
  - ❌ Z4 M40i | variant=HF51 ta=e1*2007/46*1949*08 | 4320x1860x1300 wb=2470 | 250kW/339.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="Z4 ROADSTER" rdw="Z4"; potência incompatível: catálogo=197cv rdw=339.9cv (250kW máx)
  - ❌ Z4 SDRIVE30I | variant=HF31 ta=e1*2007/46*1949*03 | 4320x1860x1300 wb=2470 | 190kW/258.3cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="Z4 ROADSTER" rdw="Z4"; potência incompatível: catálogo=197cv rdw=258.3cv (190kW máx)

### renault-4-roland-garros — RENAULT 4 ROLAND GARROS [conflito]

- Catálogo: 150 cv, PHEV, dims {"lengthMm":4144,"widthMm":1808,"heightMm":1552,"wheelbaseMm":2624}
- Motivo: existem 90 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='RENAULT' AND handelsbenaming like '%4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (3094 linhas, 90 grupos)
  - ❌ RENAULT 4 E-TECH ELECTRIC | variant=RHE ta=e2*2018/858*00093*10 | 4140x1800x1550 wb=2620 | 110kW/149.6cv cont=78kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 ROLAND GARROS" rdw="4"; motorização incompatível: catálogo=PHEV rdw=[Elektriciteit]
  - ❌ RENAULT 4 E-TECH ELECTRIC | variant=RNE ta=e2*2018/858*00115*01 | 4140x1800x1570 wb=2620 | 110kW/149.6cv cont=78kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 ROLAND GARROS" rdw="4"; motorização incompatível: catálogo=PHEV rdw=[Elektriciteit]
  - ❌ TWIZY 45 | variant=VYA ta=e2*168/2013*00001*03 | 2340x1230x1450 wb=1690 | ?kW/?cv cont=4kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 ROLAND GARROS" rdw="TWIZY"; motorização incompatível: catálogo=PHEV rdw=[Elektriciteit]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ RENAULT 4 E-TECH ELECTRIC | variant=RNE ta=e2*2018/858*00115*05 | 4140x1800x1550 wb=2620 | 90kW/122.4cv cont=78kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="4 ROLAND GARROS" rdw="4"; motorização incompatível: catálogo=PHEV rdw=[Elektriciteit]
  - ❌ 10X4 MIDLIFT | variant=? ta=? | 9590x2550x3750 wb=7010 | 390kW/530.3cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="4 ROLAND GARROS" rdw="10X4 MIDLIFT"; motorização incompatível: catálogo=PHEV rdw=[Diesel]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 10X4 MID-LIFT | variant=? ta=? | 9560x2550x3490 wb=6970 | 390kW/530.3cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="4 ROLAND GARROS" rdw="10X4 MID LIFT"; motorização incompatível: catálogo=PHEV rdw=[Diesel]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ K 450 6X6 | variant=? ta=? | 8820x2550x3870 wb=5740 | 330kW/448.7cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="4 ROLAND GARROS" rdw="K"; motorização incompatível: catálogo=PHEV rdw=[Diesel]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 10X4 MIDLIFT | variant=? ta=? | 9750x2550x3300 wb=6970 | 360kW/489.5cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="4 ROLAND GARROS" rdw="10X4 MIDLIFT"; motorização incompatível: catálogo=PHEV rdw=[Diesel]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ 10X4 QUADRO | variant=? ta=? | 7740x2550x3700 wb=6010 | 390kW/530.3cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="4 ROLAND GARROS" rdw="10X4 QUADRO"; motorização incompatível: catálogo=PHEV rdw=[Diesel]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ DC PVT 06 V006-V4 | variant=? ta=? | 5480x1960x1940 wb=3500 | 125kW/170cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="4 ROLAND GARROS" rdw="DC PVT"; motorização incompatível: catálogo=PHEV rdw=[Diesel]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ MASTER T 35 L3/H2 2,5 DCI Q 107KW E4 FAP | variant=? ta=? | 5920x2000x2750 wb=4080 | 107kW/145.5cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="4 ROLAND GARROS" rdw="MASTER T"; motorização incompatível: catálogo=PHEV rdw=[Diesel]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ RENAULT 4 | variant=? ta=? | 3670x1490x1550 wb=2440 | 25kW/34cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="4 ROLAND GARROS" rdw="4"; motorização incompatível: catálogo=PHEV rdw=[Benzine]

### dacia-sandero-citadino — DACIA SANDERO CITADINO [conflito]

- Catálogo: ? cv, Petrol, dims {"lengthMm":4102,"widthMm":1853,"heightMm":1496,"wheelbaseMm":2604}
- Motivo: existem 199 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='DACIA' AND handelsbenaming like '%SANDERO%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 199 grupos)
  - ❌ SANDERO | variant=5SDL1 ta=e2*2001/116*0314*83 | 4080x1760x1530 wb=2590 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO CITADINO" rdw="SANDERO"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ SANDERO | variant=BEV ta=e19*2007/46*0026*04 | 4100x1780x1530 wb=2600 | 67kW/91.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO CITADINO" rdw="SANDERO"
  - ❌ SANDERO | variant=BEV ta=e19*2007/46*0026*05 | 4100x1780x1530 wb=2600 | 74kW/100.6cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="SANDERO CITADINO" rdw="SANDERO"
  - ❌ SANDERO | variant=BEV ta=e19*2007/46*0026*20 | 4100x1780x1530 wb=2600 | 81kW/110.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO CITADINO" rdw="SANDERO"
  - ❌ SANDERO | variant=BEV ta=e19*2007/46*0026*06 | 4100x1780x1530 wb=2600 | 67kW/91.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO CITADINO" rdw="SANDERO"
  - ❌ SANDERO | variant=5SDA1 ta=e2*2001/116*0314*78 | 4060x1730x1520 wb=2590 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO CITADINO" rdw="SANDERO"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ SANDERO | variant=BES ta=e19*2007/46*0026*04 | 4090x1760x1490 wb=2600 | 67kW/91.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO CITADINO" rdw="SANDERO"
  - ❌ SANDERO | variant=5SDL1 ta=e2*2001/116*0314*83 | 4060x1730x1520 wb=2590 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO CITADINO" rdw="SANDERO"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ SANDERO | variant=05EV ta=e2*2001/116*0314*93 | 4080x1760x1530 wb=2590 | 74kW/100.6cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="SANDERO CITADINO" rdw="SANDERO"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ SANDERO | variant=BES ta=e19*2007/46*0026*26 | 4090x1760x1490 wb=2600 | 74kW/100.6cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="SANDERO CITADINO" rdw="SANDERO"
  - ❌ SANDERO | variant=5SDA1 ta=e2*2001/116*0314*80 | 4080x1760x1530 wb=2590 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO CITADINO" rdw="SANDERO"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ SANDERO | variant=5SDA1 ta=e2*2001/116*0314*79 | 4080x1760x1530 wb=2590 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO CITADINO" rdw="SANDERO"; dimensões em conflito (>10mm em todos os campos comparados)

### dacia-sandero-stepway-crossover — DACIA SANDERO STEPWAY CROSSOVER [conflito]

- Catálogo: ? cv, Petrol, dims {"lengthMm":4102,"widthMm":1853,"heightMm":1496,"wheelbaseMm":2604}
- Motivo: existem 193 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='DACIA' AND handelsbenaming like '%SANDERO%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 193 grupos)
  - ❌ SANDERO | variant=5SDL1 ta=e2*2001/116*0314*83 | 4080x1760x1530 wb=2590 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO STEPWAY CROSSOVER" rdw="SANDERO"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ SANDERO | variant=BEV ta=e19*2007/46*0026*04 | 4100x1780x1530 wb=2600 | 67kW/91.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO STEPWAY CROSSOVER" rdw="SANDERO"
  - ❌ SANDERO | variant=BEV ta=e19*2007/46*0026*05 | 4100x1780x1530 wb=2600 | 67kW/91.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO STEPWAY CROSSOVER" rdw="SANDERO"
  - ❌ SANDERO | variant=5SDL1 ta=e2*2001/116*0314*83 | 4060x1730x1520 wb=2590 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO STEPWAY CROSSOVER" rdw="SANDERO"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ SANDERO | variant=BEV ta=e19*2007/46*0026*06 | 4100x1780x1530 wb=2600 | 67kW/91.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO STEPWAY CROSSOVER" rdw="SANDERO"
  - ❌ SANDERO | variant=5SDA1 ta=e2*2001/116*0314*78 | 4060x1730x1520 wb=2590 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO STEPWAY CROSSOVER" rdw="SANDERO"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ SANDERO | variant=5SDL1 ta=e2*2001/116*0314*81 | 4080x1760x1530 wb=2590 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO STEPWAY CROSSOVER" rdw="SANDERO"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ SANDERO | variant=BES ta=e19*2007/46*0026*26 | 4090x1760x1490 wb=2600 | 74kW/100.6cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="SANDERO STEPWAY CROSSOVER" rdw="SANDERO"
  - ❌ SANDERO | variant=05EV ta=e2*2001/116*0314*93 | 4080x1760x1530 wb=2590 | 74kW/100.6cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="SANDERO STEPWAY CROSSOVER" rdw="SANDERO"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ SANDERO | variant=BES ta=e19*2007/46*0026*04 | 4090x1760x1490 wb=2600 | 67kW/91.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO STEPWAY CROSSOVER" rdw="SANDERO"
  - ❌ SANDERO | variant=BEV ta=e19*2007/46*0026*25 | 4100x1780x1530 wb=2600 | 81kW/110.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO STEPWAY CROSSOVER" rdw="SANDERO"
  - ❌ SANDERO | variant=BEV ta=e19*2007/46*0026*20 | 4100x1780x1530 wb=2600 | 81kW/110.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SANDERO STEPWAY CROSSOVER" rdw="SANDERO"

### dacia-logan-berlina — DACIA LOGAN BERLINA [conflito]

- Catálogo: ? cv, EV, dims {"lengthMm":4410,"widthMm":1853,"heightMm":1500,"wheelbaseMm":2649}
- Motivo: existem 88 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='DACIA' AND handelsbenaming like '%LOGAN%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 88 grupos)
  - ❌ LOGAN | variant=7SDA1 ta=e2*2001/116*0314*78 | 4490x1730x1520 wb=2630 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="LOGAN BERLINA" rdw="LOGAN"; motorização incompatível: catálogo=EV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LOGAN | variant=7SDL1 ta=e2*2001/116*0314*83 | 4490x1730x1520 wb=2630 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="LOGAN BERLINA" rdw="LOGAN"; motorização incompatível: catálogo=EV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LOGAN | variant=7SDN1 ta=e2*2001/116*0314*83 | 4490x1730x1520 wb=2630 | 66kW/89.7cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="LOGAN BERLINA" rdw="LOGAN"; motorização incompatível: catálogo=EV rdw=[Benzine, LPG]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LOGAN | variant=7SDA1 ta=e2*2001/116*0314*79 | 4490x1730x1520 wb=2630 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="LOGAN BERLINA" rdw="LOGAN"; motorização incompatível: catálogo=EV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LOGAN | variant=7SDL1 ta=e2*2001/116*0314*84 | 4490x1730x1520 wb=2630 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="LOGAN BERLINA" rdw="LOGAN"; motorização incompatível: catálogo=EV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LOGAN | variant=7SDL1 ta=e2*2001/116*0314*83 | 4530x1760x1550 wb=2630 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="LOGAN BERLINA" rdw="LOGAN"; motorização incompatível: catálogo=EV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LOGAN | variant=7SDL1 ta=e2*2001/116*0314*81 | 4490x1730x1520 wb=2630 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="LOGAN BERLINA" rdw="LOGAN"; motorização incompatível: catálogo=EV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LOGAN | variant=7SDA1 ta=e2*2001/116*0314*80 | 4490x1730x1520 wb=2630 | 66kW/89.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="LOGAN BERLINA" rdw="LOGAN"; motorização incompatível: catálogo=EV rdw=[Benzine]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LOGAN | variant=7SDG1 ta=e2*2001/116*0314*80 | 4490x1730x1520 wb=2630 | 66kW/89.7cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="LOGAN BERLINA" rdw="LOGAN"; motorização incompatível: catálogo=EV rdw=[Benzine, LPG]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LOGAN | variant=7SDN1 ta=e2*2001/116*0314*81 | 4490x1730x1520 wb=2630 | 66kW/89.7cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="LOGAN BERLINA" rdw="LOGAN"; motorização incompatível: catálogo=EV rdw=[Benzine, LPG]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LOGAN | variant=07EV ta=e2*2001/116*0314*93 | 4530x1760x1550 wb=2630 | 74kW/100.6cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="LOGAN BERLINA" rdw="LOGAN"; motorização incompatível: catálogo=EV rdw=[Benzine, LPG]; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LOGAN | variant=07ES ta=e2*2001/116*0314*93 | 4490x1730x1520 wb=2630 | 74kW/100.6cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="LOGAN BERLINA" rdw="LOGAN"; motorização incompatível: catálogo=EV rdw=[Benzine, LPG]; dimensões em conflito (>10mm em todos os campos comparados)

### dacia-jogger-hibrido — DACIA JOGGER HIBRIDO [conflito]

- Catálogo: ? cv, HEV, dims {"lengthMm":4550,"widthMm":1853,"heightMm":1673,"wheelbaseMm":2898}
- Motivo: existem 67 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='DACIA' AND handelsbenaming like '%JOGGER%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 67 grupos)
  - ❌ JOGGER | variant=RES ta=e19*2007/46*0026*20 | 4550x1780x1630 wb=2900 | 81kW/110.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="JOGGER HIBRIDO" rdw="JOGGER"
  - ❌ JOGGER | variant=RHS ta=e19*2007/46*0026*25 | 4550x1780x1630 wb=2900 | 69kW/93.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="JOGGER HIBRIDO" rdw="JOGGER"
  - ❌ JOGGER | variant=RES ta=e19*2007/46*0026*17 | 4550x1780x1630 wb=2900 | 74kW/100.6cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="JOGGER HIBRIDO" rdw="JOGGER"
  - ❌ JOGGER | variant=RHS ta=e19*2007/46*0026*23 | 4550x1780x1630 wb=2900 | 69kW/93.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="JOGGER HIBRIDO" rdw="JOGGER"
  - ❌ JOGGER | variant=RES ta=e19*2007/46*0026*23 | 4550x1780x1630 wb=2900 | 74kW/100.6cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="JOGGER HIBRIDO" rdw="JOGGER"
  - ❌ JOGGER | variant=RES ta=e19*2007/46*0026*11 | 4550x1780x1630 wb=2900 | 74kW/100.6cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="JOGGER HIBRIDO" rdw="JOGGER"
  - ❌ JOGGER | variant=RHS ta=e19*2007/46*0026*33 | 4550x1780x1630 wb=2900 | 80kW/108.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="JOGGER HIBRIDO" rdw="JOGGER"
  - ❌ JOGGER | variant=RES ta=e19*2007/46*0026*25 | 4550x1780x1630 wb=2900 | 74kW/100.6cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="JOGGER HIBRIDO" rdw="JOGGER"
  - ❌ JOGGER | variant=RHS ta=e19*2007/46*0026*20 | 4550x1780x1630 wb=2900 | 69kW/93.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="JOGGER HIBRIDO" rdw="JOGGER"
  - ❌ JOGGER | variant=RHS ta=e19*2007/46*0026*38 | 4550x1780x1630 wb=2900 | 80kW/108.8cv cont=24kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="JOGGER HIBRIDO" rdw="JOGGER"
  - ❌ JOGGER | variant=RES ta=e19*2007/46*0026*16 | 4550x1780x1630 wb=2900 | 74kW/100.6cv cont=?kW | fuel=[Benzine,LPG] | modelo base diferente: catálogo="JOGGER HIBRIDO" rdw="JOGGER"
  - ❌ JOGGER | variant=RES ta=e19*2007/46*0026*18 | 4550x1780x1630 wb=2900 | 81kW/110.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="JOGGER HIBRIDO" rdw="JOGGER"

### toyota-yaris-cross — TOYOTA YARIS CROSS [ambiguo]

- Catálogo: 116 cv, HEV, dims {"lengthMm":4172,"widthMm":1765,"heightMm":1595,"wheelbaseMm":2560}
- Motivo: 8 famílias compatíveis (18 grupos); falta evidência para escolher variante única
- Query: `merk='TOYOTA' AND handelsbenaming like '%YARIS%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 128 grupos)
  - ✅ TOYOTA YARIS CROSS | variant=MXPJ10(H) ta=e6*2018/858*00013*04 | 4170x1770x1600 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS CROSS | variant=MXPJ10(H) ta=e6*2018/858*00013*03 | 4200x1770x1600 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS CROSS | variant=MXPJ11(H) ta=e6*2018/858*00013*07 | 4170x1770x1600 wb=2560 | 68kW/92.5cv cont=43kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS CROSS | variant=MXPJ11(H) ta=e6*2018/858*00013*05 | 4200x1770x1600 wb=2560 | 68kW/92.5cv cont=43kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS CROSS | variant=MXPB10(H) ta=e6*2018/858*00013*03 | 4170x1770x1600 wb=2560 | 92kW/125.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ TOYOTA YARIS CROSS | variant=MXPJ15(H) ta=e6*2018/858*00013*03 | 4200x1770x1600 wb=2560 | 68kW/92.5cv cont=38kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS CROSS | variant=MXPJ10(H) ta=e6*2018/858*00013*03 | 4190x1770x1590 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS CROSS | variant=MXPJ11(H) ta=e6*2018/858*00013*04 | 4190x1770x1590 wb=2560 | 68kW/92.5cv cont=43kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS CROSS | variant=MXPJ15(H) ta=e6*2018/858*00013*03 | 4170x1770x1600 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA YARIS CROSS | variant=MXPJ16(H) ta=e6*2018/858*00013*04 | 4200x1770x1600 wb=2560 | 68kW/92.5cv cont=44kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS CROSS | variant=MXPJ10(H) ta=e13*2018/858*00156*00 | 4170x1770x1600 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA YARIS CROSS | variant=MXPJ10(H) ta=e13*2018/858*00156*01 | 4200x1770x1600 wb=2560 | 68kW/92.5cv cont=37kW | fuel=[Benzine,Elektriciteit] | compatível

### toyota-corolla — TOYOTA COROLLA [ambiguo]

- Catálogo: 140 cv, HEV, dims {"lengthMm":4370,"widthMm":1790,"heightMm":1460,"wheelbaseMm":2640}
- Motivo: 89 famílias compatíveis (97 grupos); falta evidência para escolher variante única
- Query: `merk='TOYOTA' AND handelsbenaming like '%COROLLA%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 99 grupos)
  - ✅ TOYOTA COROLLA | variant=ZVG13(H) ta=e6*2018/858*00186*02 | 4460x1830x1620 wb=2640 | 72kW/97.9cv cont=49kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA COROLLA | variant=ZWE211(W) ta=e6*2007/46*0318*03 | 4650x1790x1440 wb=2700 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA COROLLA | variant=ZWE211(W) ta=e6*2007/46*0318*04 | 4650x1790x1460 wb=2700 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA COROLLA | variant=MXGH12(H) ta=e6*2018/858*00186*02 | 4460x1830x1620 wb=2640 | 112kW/152.3cv cont=58kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA COROLLA | variant=ZWE211(H) ta=e6*2007/46*0318*04 | 4370x1790x1460 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA COROLLA | variant=MZEH12(W) ta=e6*2007/46*0318*04 | 4650x1790x1460 wb=2700 | 112kW/152.3cv cont=48kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA COROLLA | variant=ZWE211(W) ta=e6*2007/46*0318*06 | 4650x1790x1460 wb=2700 | 72kW/97.9cv cont=37kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA COROLLA | variant=ZWE211(H) ta=e6*2007/46*0318*03 | 4370x1790x1440 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA COROLLA | variant=ZWE211(W) ta=e6*2007/46*0318*01 | 4650x1790x1440 wb=2700 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA COROLLA | variant=ZWE219(W) ta=e6*2007/46*0318*07 | 4650x1790x1460 wb=2700 | 72kW/97.9cv cont=49kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA COROLLA | variant=MZEH12(W) ta=e6*2007/46*0318*03 | 4650x1790x1440 wb=2700 | 112kW/152.3cv cont=48kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA COROLLA | variant=ZWE211(H) ta=e6*2007/46*0318*01 | 4370x1790x1440 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Benzine,Elektriciteit] | compatível

### toyota-corolla-sedan — TOYOTA COROLLA SEDAN [conflito]

- Catálogo: 140 cv, HEV, dims {"lengthMm":4630,"widthMm":1780,"heightMm":1435,"wheelbaseMm":2700}
- Motivo: existem 99 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='TOYOTA' AND handelsbenaming like '%COROLLA%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 99 grupos)
  - ❌ TOYOTA COROLLA | variant=ZVG13(H) ta=e6*2018/858*00186*02 | 4460x1830x1620 wb=2640 | 72kW/97.9cv cont=49kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA SEDAN" rdw="COROLLA"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ TOYOTA COROLLA | variant=ZWE211(W) ta=e6*2007/46*0318*03 | 4650x1790x1440 wb=2700 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA SEDAN" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=ZWE211(W) ta=e6*2007/46*0318*04 | 4650x1790x1460 wb=2700 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA SEDAN" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=MXGH12(H) ta=e6*2018/858*00186*02 | 4460x1830x1620 wb=2640 | 112kW/152.3cv cont=58kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA SEDAN" rdw="COROLLA"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ TOYOTA COROLLA | variant=MZEH12(W) ta=e6*2007/46*0318*04 | 4650x1790x1460 wb=2700 | 112kW/152.3cv cont=48kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA SEDAN" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=ZWE211(H) ta=e6*2007/46*0318*04 | 4370x1790x1460 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="COROLLA SEDAN" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=ZWE211(H) ta=e6*2007/46*0318*03 | 4370x1790x1440 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA SEDAN" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=ZWE219(W) ta=e6*2007/46*0318*07 | 4650x1790x1460 wb=2700 | 72kW/97.9cv cont=49kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA SEDAN" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=ZWE211(W) ta=e6*2007/46*0318*01 | 4650x1790x1440 wb=2700 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA SEDAN" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=ZWE211(W) ta=e6*2007/46*0318*06 | 4650x1790x1460 wb=2700 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA SEDAN" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=MZEH12(W) ta=e6*2007/46*0318*03 | 4650x1790x1440 wb=2700 | 112kW/152.3cv cont=48kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA SEDAN" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=ZWE211(H) ta=e6*2007/46*0318*01 | 4370x1790x1440 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA SEDAN" rdw="COROLLA"

### toyota-corolla-cross — TOYOTA COROLLA CROSS [conflito]

- Catálogo: 140 cv, HEV, dims {"lengthMm":4460,"widthMm":1825,"heightMm":1620,"wheelbaseMm":2640}
- Motivo: existem 107 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='TOYOTA' AND handelsbenaming like '%COROLLA%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 107 grupos)
  - ❌ TOYOTA COROLLA | variant=ZWE211(W) ta=e6*2007/46*0318*03 | 4650x1790x1440 wb=2700 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA CROSS" rdw="COROLLA"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ TOYOTA COROLLA | variant=ZVG13(H) ta=e6*2018/858*00186*02 | 4460x1830x1620 wb=2640 | 72kW/97.9cv cont=49kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA CROSS" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=ZWE211(W) ta=e6*2007/46*0318*04 | 4650x1790x1460 wb=2700 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA CROSS" rdw="COROLLA"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ TOYOTA COROLLA | variant=MXGH12(H) ta=e6*2018/858*00186*02 | 4460x1830x1620 wb=2640 | 112kW/152.3cv cont=58kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA CROSS" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=ZWE211(H) ta=e6*2007/46*0318*04 | 4370x1790x1460 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA CROSS" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=MZEH12(W) ta=e6*2007/46*0318*04 | 4650x1790x1460 wb=2700 | 112kW/152.3cv cont=48kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA CROSS" rdw="COROLLA"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ TOYOTA COROLLA | variant=ZWE211(H) ta=e6*2007/46*0318*03 | 4370x1790x1440 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA CROSS" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=ZWE211(W) ta=e6*2007/46*0318*06 | 4650x1790x1460 wb=2700 | 72kW/97.9cv cont=37kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="COROLLA CROSS" rdw="COROLLA"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ TOYOTA COROLLA | variant=ZWE219(W) ta=e6*2007/46*0318*07 | 4650x1790x1460 wb=2700 | 72kW/97.9cv cont=49kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA CROSS" rdw="COROLLA"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ TOYOTA COROLLA | variant=MZEH12(W) ta=e6*2007/46*0318*03 | 4650x1790x1440 wb=2700 | 112kW/152.3cv cont=48kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA CROSS" rdw="COROLLA"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ TOYOTA COROLLA | variant=ZWE211(H) ta=e6*2007/46*0318*01 | 4370x1790x1440 wb=2640 | 72kW/97.9cv cont=37kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="COROLLA CROSS" rdw="COROLLA"
  - ❌ TOYOTA COROLLA | variant=ZWE219(W) ta=e6*2007/46*0318*10 | 4650x1790x1460 wb=2700 | 72kW/97.9cv cont=49kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COROLLA CROSS" rdw="COROLLA"; dimensões em conflito (>10mm em todos os campos comparados)

### toyota-prius-plug-in — TOYOTA PRIUS PLUG-IN [ambiguo]

- Catálogo: 223 cv, PHEV, dims {"lengthMm":4599,"widthMm":1782,"heightMm":1420,"wheelbaseMm":2750}
- Motivo: 6 famílias compatíveis (6 grupos); falta evidência para escolher variante única
- Query: `merk='TOYOTA' AND handelsbenaming like '%PRIUS%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (3351 linhas, 80 grupos)
  - ✅ TOYOTA PRIUS PLUG-IN HYBRID | variant=ZVW35(H) ta=e11*2007/46*0015*07 | 4480x1750x1490 wb=2700 | 73kW/99.3cv cont=18kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ TOYOTA PRIUS PLUG-IN HYBRID | variant=ZVW35(H) ta=e11*2007/46*0015*02 | 4480x1750x1490 wb=2700 | 73kW/99.3cv cont=18kW | fuel=[Benzine,Elektriciteit] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ TOYOTA PRIUS PLUG-IN HYBRID | variant=ZVW35(H) ta=e11*2007/46*0015*03 | 4480x1750x1490 wb=2700 | 73kW/99.3cv cont=18kW | fuel=[Benzine,Elektriciteit] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ TOYOTA PRIUS PLUG-IN HYBRID | variant=ZVW35(H) ta=e11*2007/46*0015*05 | 4480x1750x1490 wb=2700 | 73kW/99.3cv cont=18kW | fuel=[Benzine,Elektriciteit] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ TOYOTA PRIUS PLUG-IN HYBRID | variant=ZVW35(H) ta=e11*2007/46*0015*06 | 4480x1750x1490 wb=2700 | 73kW/99.3cv cont=18kW | fuel=[Benzine,Elektriciteit] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ TOYOTA PRIUS PLUG-IN HYBRID | variant=? ta=? | 4480x1750x1490 wb=2700 | 73kW/99.3cv cont=18kW | fuel=[Benzine,Elektriciteit] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)

### toyota-rav4 — TOYOTA RAV4 [ambiguo]

- Catálogo: 272 cv, HEV, dims {"lengthMm":4600,"widthMm":1855,"heightMm":1685,"wheelbaseMm":2690}
- Motivo: 80 famílias compatíveis (104 grupos); falta evidência para escolher variante única
- Query: `merk='TOYOTA' AND handelsbenaming like '%RAV4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 105 grupos)
  - ✅ TOYOTA RAV4 | variant=AXAH54(N) ta=e6*2007/46*0289*01 | 4600x1860x1690 wb=2690 | 131kW/178.1cv cont=48kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA RAV4 | variant=AXAL52(N) ta=e6*2007/46*0289*04 | 4600x1860x1690 wb=2690 | 131kW/178.1cv cont=48kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA RAV4 | variant=AXAH54(N) ta=e6*2007/46*0289*02 | 4600x1860x1690 wb=2690 | 131kW/178.1cv cont=48kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA RAV4 | variant=AXAL54(N) ta=e6*2007/46*0289*04 | 4600x1860x1690 wb=2690 | 131kW/178.1cv cont=48kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA RAV4 | variant=AXAH52(N) ta=e6*2007/46*0289*02 | 4600x1860x1690 wb=2690 | 131kW/178.1cv cont=48kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA RAV4 | variant=AXAH52(N) ta=e6*2007/46*0289*00 | 4600x1860x1690 wb=2690 | 131kW/178.1cv cont=48kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA RAV4 | variant=AXAH52(N) ta=e6*2007/46*0289*01 | 4600x1860x1690 wb=2690 | 131kW/178.1cv cont=48kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA RAV4 | variant=AXAP54(N) ta=e6*2007/46*0429*00 | 4600x1860x1690 wb=2690 | 136kW/184.9cv cont=64kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA RAV4 | variant=AXAP54(N) ta=e6*2007/46*0429*05 | 4600x1860x1690 wb=2690 | 174kW/236.6cv cont=75kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TOYOTA RAV4 | variant=AXAL52(N) ta=e6*2007/46*0289*03 | 4600x1860x1690 wb=2690 | 131kW/178.1cv cont=48kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA RAV4 | variant=AXAL54(N) ta=e6*2007/46*0289*03 | 4600x1860x1690 wb=2690 | 131kW/178.1cv cont=48kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ TOYOTA RAV4 | variant=AVA44(N) ta=e6*2007/46*0166*02 | 4610x1850x1680 wb=2660 | 114kW/155cv cont=24kW | fuel=[Elektriciteit,Benzine] | compatível

### toyota-bz4x-touring — TOYOTA BZ4X TOURING [conflito]

- Catálogo: 224 cv, EV, dims {"lengthMm":4830,"widthMm":1860,"heightMm":1675,"wheelbaseMm":2850}
- Motivo: existem 9 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='TOYOTA' AND handelsbenaming like '%BZ4X%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 9 grupos)
  - ❌ TOYOTA BZ4X | variant=XEAM10(W) ta=e6*2018/858*00144*04 | 4690x1860x1650 wb=2850 | 150kW/203.9cv cont=73kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="BZ4X TOURING" rdw="BZ4X"; potência incompatível: catálogo=224cv rdw=203.9cv (150kW máx)
  - ❌ TOYOTA BZ4X | variant=XEAM11(W) ta=e6*2018/858*00144*06 | 4690x1860x1650 wb=2850 | 167kW/227.1cv cont=64kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="BZ4X TOURING" rdw="BZ4X"; potência incompatível: catálogo=224cv rdw=227.1cv (167kW máx)
  - ❌ TOYOTA BZ4X TOURING | variant=XEAM12(W) ta=e6*2018/858*00388*00 | 4830x1860x1680 wb=2850 | 167kW/227.1cv cont=64kW | fuel=[Elektriciteit] | potência incompatível: catálogo=224cv rdw=227.1cv (167kW máx)
  - ❌ TOYOTA BZ4X TOURING | variant=XEAM17(W) ta=e6*2018/858*00388*00 | 4830x1860x1680 wb=2850 | 334kW/454.1cv cont=128kW | fuel=[Elektriciteit] | potência incompatível: catálogo=224cv rdw=454.1cv (334kW máx)
  - ❌ TOYOTA BZ4X | variant=YEAM15(W) ta=e6*2018/858*00144*03 | 4690x1860x1650 wb=2850 | 160kW/217.5cv cont=118kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="BZ4X TOURING" rdw="BZ4X"; potência incompatível: catálogo=224cv rdw=217.5cv (160kW máx)
  - ❌ TOYOTA BZ4X | variant=XEAM15(W) ta=e6*2018/858*00144*06 | 4690x1860x1650 wb=2850 | 255.3kW/347.1cv cont=135.9kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="BZ4X TOURING" rdw="BZ4X"; potência incompatível: catálogo=224cv rdw=347.1cv (255.3kW máx)
  - ❌ TOYOTA BZ4X | variant=? ta=? | 4690x1860x1650 wb=2850 | 167kW/227.1cv cont=64kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="BZ4X TOURING" rdw="BZ4X"; potência incompatível: catálogo=224cv rdw=227.1cv (167kW máx)
  - ❌ BZ4X | variant=? ta=? | 4690x1860x1650 wb=2850 | ?kW/?cv cont=150kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="BZ4X TOURING" rdw="BZ4X"
  - ❌ TOYOTA BZ4X | variant=YEAM15(W) ta=e13*2018/858*00303*01 | 4690x1860x1650 wb=2850 | 80kW/108.8cv cont=59kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="BZ4X TOURING" rdw="BZ4X"; potência incompatível: catálogo=224cv rdw=108.8cv (80kW máx)

### toyota-land-cruiser-250 — TOYOTA LAND CRUISER 250 [ambiguo]

- Catálogo: 205 cv, HEV, dims {"lengthMm":4925,"widthMm":1980,"heightMm":1935,"wheelbaseMm":2850}
- Motivo: 6 famílias compatíveis (58 grupos); falta evidência para escolher variante única
- Query: `merk='TOYOTA' AND handelsbenaming like '%LAND%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2450 linhas, 251 grupos)
  - ✅ TOYOTA LAND CRUISER | variant=? ta=? | 4930x1980x1930 wb=2850 | 151kW/205.3cv cont=?kW | fuel=[Diesel] | compatível
  - ✅ TOYOTA LAND CRUISER | variant=? ta=? | 4930x1980x1940 wb=2850 | 151kW/205.3cv cont=?kW | fuel=[Diesel] | compatível
  - ✅ TOYOTA LAND CRUISER | variant=GDJ250(N) ta=e6*2018/858*00296*00 | 4930x1980x1930 wb=2850 | 151kW/205.3cv cont=?kW | fuel=[Diesel] | compatível
  - ✅ LAND CRUISER | variant=? ta=? | 5300x1790x1970 wb=3170 | 167kW/227.1cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ LAND CRUISER | variant=? ta=? | 5080x1740x2090 wb=2950 | 167kW/227.1cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ LAND CRUISER | variant=? ta=? | 4900x1900x1960 wb=2750 | 167kW/227.1cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ TOYOTA LAND CRUISER | variant=GDJ250(N) ta=e6*2018/858*00296*00 | 4930x1980x1940 wb=2850 | 151kW/205.3cv cont=?kW | fuel=[Diesel] | compatível
  - ✅ LAND CRUISER | variant=? ta=? | 5350x1790x2000 wb=3160 | 167kW/227.1cv cont=?kW | fuel=[Benzine,LPG] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ LAND CRUISER | variant=? ta=? | 4850x1880x1870 wb=2790 | 183kW/248.8cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ LAND CRUISER | variant=? ta=? | 4900x1790x1960 wb=2950 | 167kW/227.1cv cont=?kW | fuel=[Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ LAND CRUISER | variant=? ta=? | 4720x1880x1860 wb=2790 | 120kW/163.2cv cont=?kW | fuel=[Diesel] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ LAND CRUISER | variant=? ta=? | 4850x1900x1850 wb=2800 | 130kW/176.8cv cont=?kW | fuel=[Diesel] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)

### toyota-gr-yaris — TOYOTA GR YARIS [conflito]

- Catálogo: 280 cv, EV, dims {"lengthMm":3995,"widthMm":1805,"heightMm":1455,"wheelbaseMm":2560}
- Motivo: existem 14 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='TOYOTA' AND handelsbenaming like '%GR%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (228 linhas, 14 grupos)
  - ❌ TOYOTA GR YARIS | variant=GXPA16(G) ta=e6*2007/46*0454*00 | 4000x1810x1460 wb=2560 | 192kW/261cv cont=?kW | fuel=[Benzine] | motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=280cv rdw=261.0cv (192kW máx)
  - ❌ TOYOTA GR YARIS | variant=GXPA16(G) ta=e6*2007/46*0454*01 | 4000x1810x1460 wb=2560 | 192kW/261cv cont=?kW | fuel=[Benzine] | motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=280cv rdw=261.0cv (192kW máx)
  - ❌ TOYOTA GR 86 | variant=ZN8 ta=e13*2018/858*00225*02 | 4270x1780x1310 wb=2580 | 172kW/233.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GR YARIS" rdw="GR"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=280cv rdw=233.9cv (172kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ TOYOTA GR YARIS | variant=GXPA16(G) ta=e6*2007/46*0454*02 | 4000x1810x1460 wb=2560 | 206kW/280.1cv cont=?kW | fuel=[Benzine] | motorização incompatível: catálogo=EV rdw=[Benzine]
  - ❌ TOYOTA YARIS GRMN | variant=NSP13(MG) ta=e11*KS07/46*4079*00 | 3950x1700x1490 wb=2510 | 156kW/212.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GR YARIS" rdw="YARIS GRMN"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=280cv rdw=212.1cv (156kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ TOYOTA GR YARIS | variant=GXPA16(G) ta=e6*2007/46*0454*03 | 4000x1810x1460 wb=2560 | 206kW/280.1cv cont=?kW | fuel=[Benzine] | motorização incompatível: catálogo=EV rdw=[Benzine]
  - ❌ LAND CRUISER 300 GR SPORT | variant=? ta=? | 5020x1980x1890 wb=2850 | 305kW/414.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GR YARIS" rdw="LAND CRUISER"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=280cv rdw=414.7cv (305kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ LANDCRUISER 300 GR SPORT | variant=? ta=? | 5020x1980x1890 wb=2850 | 305kW/414.7cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GR YARIS" rdw="LANDCRUISER"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=280cv rdw=414.7cv (305kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ TOYOTA YARIS GRMN | variant=? ta=? | 3950x1700x1490 wb=2510 | 156kW/212.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GR YARIS" rdw="YARIS GRMN"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=280cv rdw=212.1cv (156kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ TOYOTA GR YARIS | variant=? ta=? | 4000x1810x1460 wb=2560 | 192kW/261cv cont=?kW | fuel=[Benzine] | motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=280cv rdw=261.0cv (192kW máx)
  - ❌ GR COROLLA | variant=? ta=? | 4400x1840x1450 wb=2640 | 223.7kW/304.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GR YARIS" rdw="GR COROLLA"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=280cv rdw=304.1cv (223.7kW máx)
  - ❌ TOYOTA GR YARIS | variant=? ta=? | 3830x1800x1480 wb=2560 | 192kW/261cv cont=?kW | fuel=[Benzine] | motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=280cv rdw=261.0cv (192kW máx)

### toyota-proace-city — TOYOTA PROACE CITY [conflito]

- Catálogo: 100 cv, EV, dims {"lengthMm":4403,"widthMm":1848,"heightMm":1880,"wheelbaseMm":2785}
- Motivo: existem 433 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='TOYOTA' AND handelsbenaming like '%PROACE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 433 grupos)
  - ❌ PROACE | variant=1 ta=e2*2007/46*0538*17 | 5310x1920x1940 wb=3280 | 100kW/136cv cont=57kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PROACE CITY" rdw="PROACE"; potência incompatível: catálogo=100cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=L ta=e2*2007/46*0538*25 | 5330x1920x1910 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=100cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*04 | 5310x1920x1940 wb=3280 | 90kW/122.4cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=100cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*03 | 5310x1920x1940 wb=3280 | 130kW/176.8cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=100cv rdw=176.8cv (130kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=L ta=e2*2007/46*0538*24 | 5330x1920x1910 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=100cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*10 | 5310x1920x1940 wb=3280 | 90kW/122.4cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=100cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE CITY | variant=F ta=e2*2007/46*0686*01 | 4400x1850x1880 wb=2790 | 96kW/130.5cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=100cv rdw=130.5cv (96kW máx)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*20 | 4960x1920x1940 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=100cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=1 ta=e2*2007/46*0538*20 | 5310x1920x1940 wb=3280 | 100kW/136cv cont=57kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PROACE CITY" rdw="PROACE"; potência incompatível: catálogo=100cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=B ta=e2*2007/46*0538*04 | 4610x1920x1910 wb=2930 | 70kW/95.2cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=100cv rdw=95.2cv (70kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=1 ta=e2*2007/46*0538*20 | 4960x1920x1900 wb=3280 | 100kW/136cv cont=57kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PROACE CITY" rdw="PROACE"; potência incompatível: catálogo=100cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*20 | 5310x1920x1940 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=100cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### toyota-proace-city-verso — TOYOTA PROACE CITY VERSO [conflito]

- Catálogo: 110 cv, EV, dims {"lengthMm":4403,"widthMm":1848,"heightMm":1880,"wheelbaseMm":2785}
- Motivo: existem 437 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='TOYOTA' AND handelsbenaming like '%PROACE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 437 grupos)
  - ❌ PROACE | variant=L ta=e2*2007/46*0538*25 | 5330x1920x1910 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY VERSO" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=110cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=L ta=e2*2007/46*0538*24 | 5330x1920x1910 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY VERSO" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=110cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*04 | 5310x1920x1940 wb=3280 | 110kW/149.6cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY VERSO" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=110cv rdw=149.6cv (110kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*22 | 5310x1920x1940 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY VERSO" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=110cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*03 | 5310x1920x1940 wb=3280 | 130kW/176.8cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY VERSO" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=110cv rdw=176.8cv (130kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE CITY | variant=F ta=e2*2007/46*0686*20 | 4400x1850x1880 wb=2790 | 75kW/102cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY VERSO" rdw="PROACE CITY"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=110cv rdw=102.0cv (75kW máx)
  - ❌ PROACE CITY | variant=D ta=e2*2007/46*0686*21 | 4400x1850x1880 wb=2790 | 75kW/102cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY VERSO" rdw="PROACE CITY"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=110cv rdw=102.0cv (75kW máx)
  - ❌ PROACE | variant=B ta=e2*2007/46*0538*04 | 4610x1920x1910 wb=2930 | 70kW/95.2cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY VERSO" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=110cv rdw=95.2cv (70kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*05 | 5310x1920x1940 wb=3280 | 90kW/122.4cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY VERSO" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=110cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*21 | 5310x1920x1940 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY VERSO" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=110cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*23 | 5310x1920x1940 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY VERSO" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=110cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*20 | 5310x1920x1940 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE CITY VERSO" rdw="PROACE"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=110cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### toyota-proace — TOYOTA PROACE [conflito]

- Catálogo: 120 cv, EV, dims {"lengthMm":4980,"widthMm":1920,"heightMm":1910,"wheelbaseMm":3275}
- Motivo: existem 430 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='TOYOTA' AND handelsbenaming like '%PROACE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 430 grupos)
  - ❌ PROACE | variant=L ta=e2*2007/46*0538*25 | 5330x1920x1910 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=120cv rdw=144.1cv (106kW máx)
  - ❌ PROACE | variant=L ta=e2*2007/46*0538*24 | 5330x1920x1910 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=120cv rdw=144.1cv (106kW máx)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*04 | 5310x1920x1940 wb=3280 | 110kW/149.6cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=120cv rdw=149.6cv (110kW máx)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*03 | 5310x1920x1940 wb=3280 | 130kW/176.8cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=120cv rdw=176.8cv (130kW máx)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*22 | 5310x1920x1940 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=120cv rdw=144.1cv (106kW máx)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*20 | 5310x1920x1940 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=120cv rdw=144.1cv (106kW máx)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*21 | 5310x1920x1940 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=120cv rdw=144.1cv (106kW máx)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*20 | 4960x1920x1940 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=120cv rdw=144.1cv (106kW máx)
  - ❌ PROACE | variant=B ta=e2*2007/46*0538*04 | 4610x1920x1910 wb=2930 | 70kW/95.2cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=120cv rdw=95.2cv (70kW máx)
  - ❌ PROACE CITY | variant=F ta=e2*2007/46*0686*20 | 4400x1850x1880 wb=2790 | 75kW/102cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE" rdw="PROACE CITY"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=120cv rdw=102.0cv (75kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=1 ta=e2*2007/46*0538*21 | 5310x1920x1940 wb=3280 | 100kW/136cv cont=57kW | fuel=[Elektriciteit] | potência incompatível: catálogo=120cv rdw=136.0cv (100kW máx)
  - ❌ PROACE | variant=1 ta=e2*2007/46*0538*17 | 5310x1920x1940 wb=3280 | 100kW/136cv cont=57kW | fuel=[Elektriciteit] | potência incompatível: catálogo=120cv rdw=136.0cv (100kW máx)

### toyota-proace-max — TOYOTA PROACE MAX [conflito]

- Catálogo: 140 cv, EV, dims {"lengthMm":5943,"widthMm":2050,"heightMm":2254,"wheelbaseMm":4035}
- Motivo: existem 438 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='TOYOTA' AND handelsbenaming like '%PROACE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 438 grupos)
  - ❌ PROACE | variant=L ta=e2*2007/46*0538*25 | 5330x1920x1910 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=140cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=1 ta=e2*2007/46*0538*17 | 5310x1920x1940 wb=3280 | 100kW/136cv cont=57kW | fuel=[Elektriciteit] | potência incompatível: catálogo=140cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*04 | 5310x1920x1940 wb=3280 | 90kW/122.4cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=140cv rdw=122.4cv (90kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=L ta=e2*2007/46*0538*24 | 5330x1920x1910 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=140cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*03 | 5310x1920x1940 wb=3280 | 130kW/176.8cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=140cv rdw=176.8cv (130kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*20 | 4960x1920x1940 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=140cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=1 ta=e2*2007/46*0538*20 | 5310x1920x1940 wb=3280 | 100kW/136cv cont=57kW | fuel=[Elektriciteit] | potência incompatível: catálogo=140cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE CITY | variant=F ta=e2*2007/46*0686*01 | 4400x1850x1880 wb=2790 | 75kW/102cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="PROACE" rdw="PROACE CITY"; motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=140cv rdw=102.0cv (75kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*20 | 5310x1920x1940 wb=3280 | 130kW/176.8cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=140cv rdw=176.8cv (130kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*05 | 5310x1920x1940 wb=3280 | 110kW/149.6cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=140cv rdw=149.6cv (110kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=F ta=e2*2007/46*0538*22 | 5310x1920x1940 wb=3280 | 106kW/144.1cv cont=?kW | fuel=[Diesel] | motorização incompatível: catálogo=EV rdw=[Diesel]; potência incompatível: catálogo=140cv rdw=144.1cv (106kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ PROACE | variant=1 ta=e2*2007/46*0538*22 | 5310x1920x1940 wb=3280 | 100kW/136cv cont=57kW | fuel=[Elektriciteit] | potência incompatível: catálogo=140cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### cupra-terramar — CUPRA TERRAMAR [ambiguo]

- Catálogo: 204 cv, PHEV, dims {"lengthMm":4519,"widthMm":1869,"heightMm":1586,"wheelbaseMm":2676}
- Motivo: 6 famílias compatíveis (6 grupos); falta evidência para escolher variante única
- Query: `merk='CUPRA' AND handelsbenaming like '%TERRAMAR%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (3296 linhas, 8 grupos)
  - ✅ TERRAMAR E-HYBRID | variant=XDUCAX0 ta=e9*2018/858*04014*00 | 4520x1870x1590 wb=2680 | 130kW/176.8cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TERRAMAR E-HYBRID | variant=XDUCBX0 ta=e9*2018/858*04014*02 | 4520x1870x1590 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TERRAMAR | variant=XDXDBX0 ta=e9*2018/858*04014*01 | 4520x1870x1590 wb=2680 | 110kW/149.6cv cont=?kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TERRAMAR E-HYBRID | variant=XDZFAX0 ta=e9*2018/858*04014*10 | 4520x1860x1580 wb=2680 | 130kW/176.8cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TERRAMAR E-HYBRID | variant=XDZFBX0 ta=e9*2018/858*04014*10 | 4520x1860x1580 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ TERRAMAR | variant=? ta=? | 4520x1870x1590 wb=2680 | 110kW/149.6cv cont=?kW | fuel=[Elektriciteit,Benzine,LPG] | compatível

### cupra-leon — CUPRA LEON SPORTSTOURER [ambiguo]

- Catálogo: 272 cv, PHEV, dims {"lengthMm":4657,"widthMm":1799,"heightMm":1437,"wheelbaseMm":2679}
- Motivo: 4 famílias compatíveis (4 grupos); falta evidência para escolher variante única
- Query: `merk='CUPRA' AND handelsbenaming like '%LEON%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 184 grupos)
  - ✅ LEON SPORTSTOURER | variant=CFDGEAX0 ta=e9*2007/46*3167*09 | 4660x1800x1440 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ LEON SPORTSTOURER | variant=CFDGEAX0 ta=e9*2007/46*3167*08 | 4660x1800x1440 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ LEON SPORTSTOURER | variant=CFDGEAX0 ta=e9*2007/46*3167*07 | 4660x1800x1440 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ LEON SPORTSTOURER | variant=? ta=? | 4660x1800x1440 wb=2680 | 110kW/149.6cv cont=55kW | fuel=[Elektriciteit,Benzine] | compatível

### mini-cooper-5-portas — MINI COOPER 5 PORTAS [conflito]

- Catálogo: 156 cv, Petrol, dims {"lengthMm":4036,"widthMm":1744,"heightMm":1464,"wheelbaseMm":2567}
- Motivo: existem 496 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='MINI' AND handelsbenaming like '%COOPER%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 496 grupos)
  - ❌ COOPER SE | variant=XP31 ta=e1*2007/46*2063*00 | 3850x1730x1430 wb=2500 | 135kW/183.5cv cont=75kW | fuel=[Elektriciteit] | motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=156cv rdw=183.5cv (135kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COOPER SE | variant=21GC ta=e1*2018/858*00347*05 | 3860x1760x1460 wb=2530 | 160kW/217.5cv cont=65kW | fuel=[Elektriciteit] | motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=156cv rdw=217.5cv (160kW máx)
  - ❌ COOPER E | variant=11GC ta=e1*2018/858*00347*04 | 3860x1760x1460 wb=2530 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit] | motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=156cv rdw=183.5cv (135kW máx)
  - ❌ COOPER | variant=XR31 ta=e1*2007/46*1678*09 | 3820x1730x1410 wb=2500 | 100kW/136cv cont=?kW | fuel=[Benzine] | potência incompatível: catálogo=156cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COOPER SE | variant=11DJ ta=e1*2007/46*2063*05 | 3850x1730x1430 wb=2500 | 135kW/183.5cv cont=75kW | fuel=[Elektriciteit] | motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=156cv rdw=183.5cv (135kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COUNTRYMAN COOPER SE ALL4 | variant=21BS ta=e1*2007/46*1682*15 | 4300x1820x1560 wb=2670 | 92kW/125.1cv cont=28kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COOPER" rdw="COUNTRYMAN COOPER"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=156cv rdw=125.1cv (92kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COOPER SE | variant=11DJ ta=e1*2007/46*2063*02 | 3850x1730x1430 wb=2500 | 135kW/183.5cv cont=75kW | fuel=[Elektriciteit] | motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=156cv rdw=183.5cv (135kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COOPER | variant=XU71 ta=e1*2007/46*1680*06 | 3980x1730x1430 wb=2570 | 100kW/136cv cont=?kW | fuel=[Benzine] | potência incompatível: catálogo=156cv rdw=136.0cv (100kW máx)
  - ❌ CLUBMAN COOPER | variant=LV31 ta=e1*2007/46*1683*08 | 4270x1800x1440 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="COOPER" rdw="CLUBMAN COOPER"; potência incompatível: catálogo=156cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COOPER | variant=XU71 ta=e1*2007/46*1680*07 | 3980x1730x1430 wb=2570 | 100kW/136cv cont=?kW | fuel=[Benzine] | potência incompatível: catálogo=156cv rdw=136.0cv (100kW máx)
  - ❌ COOPER | variant=XS51 ta=e1*2007/46*0371*21 | 3980x1730x1430 wb=2570 | 100kW/136cv cont=?kW | fuel=[Benzine] | potência incompatível: catálogo=156cv rdw=136.0cv (100kW máx)
  - ❌ COOPER SE | variant=11DJ ta=e1*2007/46*2063*04 | 3850x1730x1430 wb=2500 | 135kW/183.5cv cont=75kW | fuel=[Elektriciteit] | motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=156cv rdw=183.5cv (135kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### mini-cooper-cabrio — MINI COOPER CABRIO [conflito]

- Catálogo: 163 cv, Petrol, dims {"lengthMm":3879,"widthMm":1744,"heightMm":1431,"wheelbaseMm":2495}
- Motivo: existem 484 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='MINI' AND handelsbenaming like '%COOPER%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 484 grupos)
  - ❌ COOPER SE | variant=XP31 ta=e1*2007/46*2063*00 | 3850x1730x1430 wb=2500 | 135kW/183.5cv cont=75kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="COOPER CABRIO" rdw="COOPER"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=163cv rdw=183.5cv (135kW máx)
  - ❌ COOPER E | variant=11GC ta=e1*2018/858*00347*02 | 3860x1760x1460 wb=2530 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="COOPER CABRIO" rdw="COOPER"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=163cv rdw=183.5cv (135kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COOPER SE | variant=21GC ta=e1*2018/858*00347*00 | 3860x1760x1460 wb=2530 | 160kW/217.5cv cont=65kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="COOPER CABRIO" rdw="COOPER"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=163cv rdw=217.5cv (160kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COOPER | variant=XR31 ta=e1*2007/46*1678*09 | 3820x1730x1410 wb=2500 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="COOPER CABRIO" rdw="COOPER"; potência incompatível: catálogo=163cv rdw=136.0cv (100kW máx)
  - ❌ COUNTRYMAN COOPER SE ALL4 | variant=21BS ta=e1*2007/46*1682*15 | 4300x1820x1560 wb=2670 | 92kW/125.1cv cont=28kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COOPER CABRIO" rdw="COUNTRYMAN COOPER"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=163cv rdw=125.1cv (92kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COOPER SE | variant=11DJ ta=e1*2007/46*2063*05 | 3850x1730x1430 wb=2500 | 135kW/183.5cv cont=75kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="COOPER CABRIO" rdw="COOPER"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=163cv rdw=183.5cv (135kW máx)
  - ❌ COOPER SE | variant=11DJ ta=e1*2007/46*2063*04 | 3850x1730x1430 wb=2500 | 135kW/183.5cv cont=75kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="COOPER CABRIO" rdw="COOPER"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=163cv rdw=183.5cv (135kW máx)
  - ❌ COOPER SE | variant=11DJ ta=e1*2007/46*2063*02 | 3850x1730x1430 wb=2500 | 135kW/183.5cv cont=75kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="COOPER CABRIO" rdw="COOPER"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=163cv rdw=183.5cv (135kW máx)
  - ❌ COOPER | variant=XU71 ta=e1*2007/46*1680*07 | 3980x1730x1430 wb=2570 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="COOPER CABRIO" rdw="COOPER"; potência incompatível: catálogo=163cv rdw=136.0cv (100kW máx)
  - ❌ COOPER C | variant=41GD ta=e1*2018/858*00373*02 | 4040x1740x1460 wb=2570 | 115kW/156.4cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="COOPER CABRIO" rdw="COOPER C"; potência incompatível: catálogo=163cv rdw=156.4cv (115kW máx)
  - ❌ COOPER | variant=XR31 ta=e1*2007/46*1678*05 | 3820x1730x1410 wb=2500 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="COOPER CABRIO" rdw="COOPER"; potência incompatível: catálogo=163cv rdw=136.0cv (100kW máx)
  - ❌ CLUBMAN COOPER | variant=LV31 ta=e1*2007/46*1683*08 | 4270x1800x1440 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="COOPER CABRIO" rdw="CLUBMAN COOPER"; potência incompatível: catálogo=163cv rdw=136.0cv (100kW máx)

### mini-cooper-3-portas — MINI COOPER 3 PORTAS [conflito]

- Catálogo: 156 cv, Petrol, dims {"lengthMm":3876,"widthMm":1744,"heightMm":1452,"wheelbaseMm":2495}
- Motivo: existem 496 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='MINI' AND handelsbenaming like '%COOPER%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 496 grupos)
  - ❌ COOPER SE | variant=XP31 ta=e1*2007/46*2063*00 | 3850x1730x1430 wb=2500 | 135kW/183.5cv cont=75kW | fuel=[Elektriciteit] | motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=156cv rdw=183.5cv (135kW máx)
  - ❌ COOPER SE | variant=21GC ta=e1*2018/858*00347*00 | 3860x1760x1460 wb=2530 | 160kW/217.5cv cont=65kW | fuel=[Elektriciteit] | motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=156cv rdw=217.5cv (160kW máx)
  - ❌ COOPER E | variant=11GC ta=e1*2018/858*00347*02 | 3860x1760x1460 wb=2530 | 135kW/183.5cv cont=55kW | fuel=[Elektriciteit] | motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=156cv rdw=183.5cv (135kW máx)
  - ❌ COOPER | variant=XR31 ta=e1*2007/46*1678*09 | 3820x1730x1410 wb=2500 | 100kW/136cv cont=?kW | fuel=[Benzine] | potência incompatível: catálogo=156cv rdw=136.0cv (100kW máx)
  - ❌ COOPER SE | variant=11DJ ta=e1*2007/46*2063*05 | 3850x1730x1430 wb=2500 | 135kW/183.5cv cont=75kW | fuel=[Elektriciteit] | motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=156cv rdw=183.5cv (135kW máx)
  - ❌ COUNTRYMAN COOPER SE ALL4 | variant=21BS ta=e1*2007/46*1682*15 | 4300x1820x1560 wb=2670 | 92kW/125.1cv cont=28kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COOPER" rdw="COUNTRYMAN COOPER"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=156cv rdw=125.1cv (92kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COOPER | variant=XU71 ta=e1*2007/46*1680*06 | 3980x1730x1430 wb=2570 | 100kW/136cv cont=?kW | fuel=[Benzine] | potência incompatível: catálogo=156cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COOPER SE | variant=11DJ ta=e1*2007/46*2063*04 | 3850x1730x1430 wb=2500 | 135kW/183.5cv cont=75kW | fuel=[Elektriciteit] | motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=156cv rdw=183.5cv (135kW máx)
  - ❌ COOPER | variant=31DH ta=e1*2007/46*1678*15 | 3860x1730x1410 wb=2500 | 100kW/136cv cont=?kW | fuel=[Benzine] | potência incompatível: catálogo=156cv rdw=136.0cv (100kW máx)
  - ❌ CLUBMAN COOPER | variant=LV31 ta=e1*2007/46*1683*08 | 4270x1800x1440 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="COOPER" rdw="CLUBMAN COOPER"; potência incompatível: catálogo=156cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COOPER | variant=XS51 ta=e1*2007/46*0371*21 | 3980x1730x1430 wb=2570 | 100kW/136cv cont=?kW | fuel=[Benzine] | potência incompatível: catálogo=156cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COOPER SE | variant=11DJ ta=e1*2007/46*2063*02 | 3850x1730x1430 wb=2500 | 135kW/183.5cv cont=75kW | fuel=[Elektriciteit] | motorização incompatível: catálogo=Petrol rdw=[Elektriciteit]; potência incompatível: catálogo=156cv rdw=183.5cv (135kW máx)

### mini-countryman-eletrico — MINI COUNTRYMAN ELÉTRICO [conflito]

- Catálogo: 204 cv, EV, dims {"lengthMm":4445,"widthMm":1843,"heightMm":1635,"wheelbaseMm":2692}
- Motivo: existem 140 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='MINI' AND handelsbenaming like '%COUNTRYMAN%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 140 grupos)
  - ❌ COUNTRYMAN E | variant=41GA ta=e1*2018/858*00370*02 | 4450x1840x1640 wb=2690 | 150kW/203.9cv cont=68kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="COUNTRYMAN ELETRICO" rdw="COUNTRYMAN"
  - ❌ COUNTRYMAN C | variant=11GA ta=e1*2018/858*00370*02 | 4440x1840x1660 wb=2690 | 115kW/156.4cv cont=9kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COUNTRYMAN ELETRICO" rdw="COUNTRYMAN C"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=204cv rdw=156.4cv (115kW máx)
  - ❌ COUNTRYMAN COOPER SE ALL4 | variant=21BS ta=e1*2007/46*1682*15 | 4300x1820x1560 wb=2670 | 92kW/125.1cv cont=28kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COUNTRYMAN ELETRICO" rdw="COUNTRYMAN COOPER"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=204cv rdw=125.1cv (92kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COUNTRYMAN E | variant=81GA ta=e1*2018/858*00370*05 | 4450x1840x1640 wb=2690 | 150kW/203.9cv cont=68kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="COUNTRYMAN ELETRICO" rdw="COUNTRYMAN"
  - ❌ COUNTRYMAN COOPER | variant=YS31 ta=e1*2007/46*1682*02 | 4300x1820x1560 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="COUNTRYMAN ELETRICO" rdw="COUNTRYMAN COOPER"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=204cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COUNTRYMAN COOPER | variant=YS31 ta=e1*2007/46*1682*01 | 4300x1820x1560 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="COUNTRYMAN ELETRICO" rdw="COUNTRYMAN COOPER"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=204cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COUNTRYMAN COOPER SE ALL4 | variant=YU71 ta=e1*2007/46*1682*07 | 4300x1820x1560 wb=2670 | 100kW/136cv cont=28kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="COUNTRYMAN ELETRICO" rdw="COUNTRYMAN COOPER"; motorização incompatível: catálogo=EV rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=204cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COUNTRYMAN COOPER SE ALL4 | variant=21BS ta=e1*2007/46*1682*10 | 4300x1820x1560 wb=2670 | 92kW/125.1cv cont=28kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COUNTRYMAN ELETRICO" rdw="COUNTRYMAN COOPER"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=204cv rdw=125.1cv (92kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COUNTRYMAN COOPER SE ALL4 | variant=21BS ta=e1*2007/46*1682*11 | 4300x1820x1560 wb=2670 | 92kW/125.1cv cont=28kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="COUNTRYMAN ELETRICO" rdw="COUNTRYMAN COOPER"; motorização incompatível: catálogo=EV rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=204cv rdw=125.1cv (92kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COUNTRYMAN COOPER | variant=21BR ta=e1*2007/46*1682*09 | 4300x1820x1560 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="COUNTRYMAN ELETRICO" rdw="COUNTRYMAN COOPER"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=204cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COUNTRYMAN COOPER | variant=YW31 ta=e1*2007/46*1682*07 | 4300x1820x1560 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="COUNTRYMAN ELETRICO" rdw="COUNTRYMAN COOPER"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=204cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ COUNTRYMAN COOPER | variant=21BR ta=e1*2007/46*1682*10 | 4300x1820x1560 wb=2670 | 100kW/136cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="COUNTRYMAN ELETRICO" rdw="COUNTRYMAN COOPER"; motorização incompatível: catálogo=EV rdw=[Benzine]; potência incompatível: catálogo=204cv rdw=136.0cv (100kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### mini-countryman — MINI COUNTRYMAN [ambiguo]

- Catálogo: 122 cv, HEV, dims {"lengthMm":4444,"widthMm":1843,"heightMm":1661,"wheelbaseMm":2692}
- Motivo: 7 famílias compatíveis (8 grupos); falta evidência para escolher variante única
- Query: `merk='MINI' AND handelsbenaming like '%COUNTRYMAN%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 142 grupos)
  - ✅ COUNTRYMAN E | variant=41GA ta=e1*2018/858*00370*03 | 4450x1840x1640 wb=2690 | 150kW/203.9cv cont=68kW | fuel=[Elektriciteit] | compatível
  - ✅ COUNTRYMAN E | variant=81GA ta=e1*2018/858*00370*06 | 4450x1840x1640 wb=2690 | 150kW/203.9cv cont=68kW | fuel=[Elektriciteit] | compatível
  - ✅ COUNTRYMAN SE ALL4 | variant=51GA ta=e1*2018/858*00370*04 | 4450x1840x1640 wb=2690 | 225kW/305.9cv cont=104kW | fuel=[Elektriciteit] | compatível
  - ✅ COUNTRYMAN SE ALL4 | variant=11HP ta=e1*2018/858*00370*05 | 4450x1840x1640 wb=2690 | 225kW/305.9cv cont=104kW | fuel=[Elektriciteit] | compatível
  - ✅ COUNTRYMAN SE ALL4 | variant=11HP ta=e1*2018/858*00370*07 | 4450x1840x1650 wb=2690 | 225kW/305.9cv cont=104kW | fuel=[Elektriciteit] | compatível
  - ✅ MINI COUNTRYMAN | variant=? ta=? | 4300x1820x1560 wb=2670 | 140kW/190.3cv cont=?kW | fuel=[Diesel] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ COUNTRYMAN E | variant=? ta=? | 4450x1840x1640 wb=2690 | 150kW/203.9cv cont=68kW | fuel=[Elektriciteit] | compatível
  - ✅ COUNTRYMAN | variant=? ta=? | 4310x2000x1560 wb=2670 | 162kW/220.3cv cont=?kW | fuel=[Elektriciteit,Benzine] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)

### alfa-romeo-stelvio-quadrifoglio — ALFA ROMEO STELVIO QUADRIFOGLIO [conflito]

- Catálogo: 527 cv, Petrol, dims {"lengthMm":4701,"widthMm":1955,"heightMm":1689,"wheelbaseMm":2821}
- Motivo: existem 73 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='ALFA ROMEO' AND handelsbenaming like '%STELVIO%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2481 linhas, 73 grupos)
  - ❌ STELVIO | variant=AXA2A ta=e3*2007/46*0435*01 | 4690x1900x1650 wb=2820 | 206kW/280.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STELVIO QUADRIFOGLIO" rdw="STELVIO"; potência incompatível: catálogo=527cv rdw=280.1cv (206kW máx)
  - ❌ STELVIO | variant=AXF2A ta=e3*2007/46*0435*03 | 4690x1900x1670 wb=2820 | 148kW/201.2cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STELVIO QUADRIFOGLIO" rdw="STELVIO"; potência incompatível: catálogo=527cv rdw=201.2cv (148kW máx)
  - ❌ STELVIO | variant=AXF2A ta=e3*2007/46*0435*06 | 4690x1900x1670 wb=2820 | 148kW/201.2cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STELVIO QUADRIFOGLIO" rdw="STELVIO"; potência incompatível: catálogo=527cv rdw=201.2cv (148kW máx)
  - ❌ STELVIO | variant=AXA2A ta=e3*2007/46*0435*08 | 4690x1900x1690 wb=2820 | 206kW/280.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STELVIO QUADRIFOGLIO" rdw="STELVIO"; potência incompatível: catálogo=527cv rdw=280.1cv (206kW máx)
  - ❌ STELVIO QUADRIFOGLIO | variant=AXG2A ta=e3*2007/46*0435*05 | 4700x1960x1680 wb=2820 | 375kW/509.9cv cont=?kW | fuel=[Benzine] | potência incompatível: catálogo=527cv rdw=509.9cv (375kW máx)
  - ❌ STELVIO | variant=AXA2A ta=e3*2007/46*0435*22 | 4690x1900x1690 wb=2820 | 206kW/280.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STELVIO QUADRIFOGLIO" rdw="STELVIO"; potência incompatível: catálogo=527cv rdw=280.1cv (206kW máx)
  - ❌ STELVIO | variant=AXA2A ta=e3*2007/46*0435*13 | 4690x1900x1690 wb=2820 | 206kW/280.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STELVIO QUADRIFOGLIO" rdw="STELVIO"; potência incompatível: catálogo=527cv rdw=280.1cv (206kW máx)
  - ❌ STELVIO | variant=AXF2A ta=e3*2007/46*0435*08 | 4690x1900x1690 wb=2820 | 148kW/201.2cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STELVIO QUADRIFOGLIO" rdw="STELVIO"; potência incompatível: catálogo=527cv rdw=201.2cv (148kW máx)
  - ❌ STELVIO | variant=AXA2A ta=e3*2007/46*0435*25 | 4690x1900x1690 wb=2820 | 206kW/280.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STELVIO QUADRIFOGLIO" rdw="STELVIO"; potência incompatível: catálogo=527cv rdw=280.1cv (206kW máx)
  - ❌ STELVIO | variant=AXA2A ta=e3*2007/46*0435*18 | 4690x1900x1690 wb=2820 | 206kW/280.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STELVIO QUADRIFOGLIO" rdw="STELVIO"; potência incompatível: catálogo=527cv rdw=280.1cv (206kW máx)
  - ❌ STELVIO | variant=AXF2A ta=e3*2007/46*0435*09 | 4690x1900x1690 wb=2820 | 148kW/201.2cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STELVIO QUADRIFOGLIO" rdw="STELVIO"; potência incompatível: catálogo=527cv rdw=201.2cv (148kW máx)
  - ❌ STELVIO | variant=AXA2A ta=e3*2007/46*0435*09 | 4690x1900x1690 wb=2820 | 206kW/280.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STELVIO QUADRIFOGLIO" rdw="STELVIO"; potência incompatível: catálogo=527cv rdw=280.1cv (206kW máx)

### alfa-romeo-giulia-quadrifoglio — ALFA ROMEO GIULIA QUADRIFOGLIO [conflito]

- Catálogo: 527 cv, Petrol, dims {"lengthMm":4643,"widthMm":1860,"heightMm":1433,"wheelbaseMm":2820}
- Motivo: existem 115 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='ALFA ROMEO' AND handelsbenaming like '%GIULIA%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2966 linhas, 115 grupos)
  - ❌ GIULIA | variant=ABA2 ta=e3*2007/46*0382*06 | 4640x1860x1440 wb=2820 | 147kW/199.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GIULIA QUADRIFOGLIO" rdw="GIULIA"; potência incompatível: catálogo=527cv rdw=199.9cv (147kW máx)
  - ❌ GIULIA | variant=ABA2 ta=e3*2007/46*0382*09 | 4640x1860x1440 wb=2820 | 147kW/199.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GIULIA QUADRIFOGLIO" rdw="GIULIA"; potência incompatível: catálogo=527cv rdw=199.9cv (147kW máx)
  - ❌ GIULIA | variant=ACA4 ta=e3*2007/46*0382*07 | 4640x1860x1450 wb=2820 | 206kW/280.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GIULIA QUADRIFOGLIO" rdw="GIULIA"; potência incompatível: catálogo=527cv rdw=280.1cv (206kW máx)
  - ❌ GIULIA | variant=ABA2 ta=e3*2007/46*0382*12 | 4640x1860x1440 wb=2820 | 148kW/201.2cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GIULIA QUADRIFOGLIO" rdw="GIULIA"; potência incompatível: catálogo=527cv rdw=201.2cv (148kW máx)
  - ❌ GIULIA | variant=ABA2 ta=e3*2007/46*0382*15 | 4640x1860x1440 wb=2820 | 148kW/201.2cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GIULIA QUADRIFOGLIO" rdw="GIULIA"; potência incompatível: catálogo=527cv rdw=201.2cv (148kW máx)
  - ❌ GIULIA | variant=ALA2 ta=e3*2007/46*0382*06 | 4640x1860x1440 wb=2820 | 132kW/179.5cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="GIULIA QUADRIFOGLIO" rdw="GIULIA"; motorização incompatível: catálogo=Petrol rdw=[Diesel]; potência incompatível: catálogo=527cv rdw=179.5cv (132kW máx)
  - ❌ GIULIA | variant=ACA4 ta=e3*2007/46*0382*30 | 4650x1860x1440 wb=2820 | 206kW/280.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GIULIA QUADRIFOGLIO" rdw="GIULIA"; potência incompatível: catálogo=527cv rdw=280.1cv (206kW máx)
  - ❌ GIULIA | variant=ACA4 ta=e3*2007/46*0382*06 | 4640x1860x1450 wb=2820 | 206kW/280.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GIULIA QUADRIFOGLIO" rdw="GIULIA"; potência incompatível: catálogo=527cv rdw=280.1cv (206kW máx)
  - ❌ GIULIA QUADRIFOGLIO | variant=AAA2 ta=e3*2007/46*0382*03 | 4640x1870x1430 wb=2820 | 375kW/509.9cv cont=?kW | fuel=[Benzine] | potência incompatível: catálogo=527cv rdw=509.9cv (375kW máx)
  - ❌ GIULIA | variant=ABA2 ta=e3*2007/46*0382*18 | 4640x1860x1440 wb=2820 | 148kW/201.2cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GIULIA QUADRIFOGLIO" rdw="GIULIA"; potência incompatível: catálogo=527cv rdw=201.2cv (148kW máx)
  - ❌ GIULIA | variant=ACA4 ta=e3*2007/46*0382*26 | 4650x1860x1440 wb=2820 | 206kW/280.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GIULIA QUADRIFOGLIO" rdw="GIULIA"; potência incompatível: catálogo=527cv rdw=280.1cv (206kW máx)
  - ❌ GIULIA | variant=ABA2 ta=e3*2007/46*0382*26 | 4640x1860x1440 wb=2820 | 148kW/201.2cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="GIULIA QUADRIFOGLIO" rdw="GIULIA"; potência incompatível: catálogo=527cv rdw=201.2cv (148kW máx)

### alfa-romeo-tonale-ibrida-plug-in — ALFA ROMEO TONALE IBRIDA PLUG-IN [conflito]

- Catálogo: 270 cv, PHEV, dims {"lengthMm":4522,"widthMm":1841,"heightMm":1614,"wheelbaseMm":2713}
- Motivo: existem 6 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='ALFA ROMEO' AND handelsbenaming like '%TONALE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (1790 linhas, 6 grupos)
  - ❌ TONALE | variant=0AGT415AA4 ta=e3*2018/858*00061*09 | 4530x1840x1600 wb=2640 | 96kW/130.5cv cont=8kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="TONALE IBRIDA PLUG" rdw="TONALE"
  - ❌ TONALE | variant=0APA413BC6 ta=e3*2018/858*00061*07 | 4530x1840x1610 wb=2640 | 132kW/179.5cv cont=44kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="TONALE IBRIDA PLUG" rdw="TONALE"
  - ❌ TONALE | variant=0APA413BC6 ta=e3*2018/858*00061*12 | 4520x1840x1610 wb=2640 | 110kW/149.6cv cont=44kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="TONALE IBRIDA PLUG" rdw="TONALE"
  - ❌ TONALE | variant=? ta=? | 4530x1840x1610 wb=2640 | 132kW/179.5cv cont=44kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="TONALE IBRIDA PLUG" rdw="TONALE"
  - ❌ TONALE EDIZIONE SPECIALE | variant=? ta=? | 4530x2080x1600 wb=2640 | 96kW/130.5cv cont=?kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="TONALE IBRIDA PLUG" rdw="TONALE EDIZIONE SPECIALE"
  - ❌ TONALE | variant=0ADT416AA3 ta=e3*2018/858*00061*04 | 4530x1840x1600 wb=2640 | 96kW/130.5cv cont=?kW | fuel=[Diesel] | modelo base diferente: catálogo="TONALE IBRIDA PLUG" rdw="TONALE"; motorização incompatível: catálogo=PHEV rdw=[Diesel]

### ds-automobiles-hibrido — DS DS 3 HYBRID [conflito]

- Catálogo: 145 cv, HEV, dims {"lengthMm":4118,"widthMm":1791,"heightMm":1536,"wheelbaseMm":2558}
- Motivo: existem 140 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='DS' AND handelsbenaming like '%3%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (3490 linhas, 140 grupos)
  - ❌ DS3 CROSSBACK | variant=J ta=e2*2007/46*0639*09 | 4120x1790x1540 wb=2560 | 100kW/136cv cont=57kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="3 HYBRID" rdw="DS3 CROSSBACK"
  - ❌ DS 3 | variant=AHMZ ta=e2*2007/46*0003*40 | 3950x1720x1480 wb=2450 | 60kW/81.6cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="3 HYBRID" rdw="3"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ DS 3 | variant=AHMZ ta=e2*2007/46*0003*48 | 3950x1720x1480 wb=2450 | 60kW/81.6cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="3 HYBRID" rdw="3"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ DS3 | variant=J ta=e2*2007/46*0639*23 | 4120x1790x1540 wb=2560 | 115kW/156.4cv cont=62kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="3 HYBRID" rdw="DS3"
  - ❌ DS 3 | variant=AHNZ ta=e2*2007/46*0003*40 | 3950x1720x1480 wb=2450 | 81kW/110.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="3 HYBRID" rdw="3"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ DS 3 | variant=AHNZ ta=e2*2007/46*0003*36 | 3950x1720x1480 wb=2450 | 81kW/110.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="3 HYBRID" rdw="3"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ DS3 CROSSBACK | variant=R ta=e2*2007/46*0639*03 | 4120x1790x1540 wb=2560 | 96kW/130.5cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="3 HYBRID" rdw="DS3 CROSSBACK"
  - ❌ DS 3 | variant=AHMZ ta=e2*2007/46*0003*50 | 3950x1720x1480 wb=2450 | 60kW/81.6cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="3 HYBRID" rdw="3"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ DS 3 | variant=AHNZ ta=e2*2007/46*0003*50 | 3950x1720x1480 wb=2450 | 81kW/110.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="3 HYBRID" rdw="3"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ DS 3 | variant=AHMZ ta=e2*2007/46*0003*36 | 3950x1720x1480 wb=2450 | 60kW/81.6cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="3 HYBRID" rdw="3"; dimensões em conflito (>10mm em todos os campos comparados)
  - ❌ DS 3 | variant=J ta=e2*2007/46*0639*25 | 4120x1790x1540 wb=2560 | 115kW/156.4cv cont=62kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="3 HYBRID" rdw="3"
  - ❌ DS 3 | variant=AHNP ta=e2*2007/46*0003*52 | 3950x1720x1480 wb=2450 | 81kW/110.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="3 HYBRID" rdw="3"; dimensões em conflito (>10mm em todos os campos comparados)

### ds-automobiles-descubra — DS N°4 E-TENSE [conflito]

- Catálogo: 213 cv, EV, dims {"lengthMm":4400,"widthMm":1830,"heightMm":1490,"wheelbaseMm":2675}
- Motivo: existem 1 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='DS' AND handelsbenaming like '%N%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5 linhas, 1 grupos)
  - ❌ NO 8 | variant=D ta=e2*2018/858*00064*07 | 4840x1900x1580 wb=2910 | 190kW/258.3cv cont=104kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="N" rdw="NO"; potência incompatível: catálogo=213cv rdw=258.3cv (190kW máx); dimensões em conflito (>10mm em todos os campos comparados)

### ds-3-e-tense — DS DS 3 E-TENSE [ambiguo]

- Catálogo: 154 cv, EV, dims {"lengthMm":4118,"widthMm":1791,"heightMm":1536,"wheelbaseMm":2558}
- Motivo: 9 famílias compatíveis (9 grupos); falta evidência para escolher variante única
- Query: `merk='DS' AND handelsbenaming like '%3%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (3490 linhas, 134 grupos)
  - ✅ DS 3 | variant=J ta=e2*2007/46*0639*25 | 4120x1790x1540 wb=2560 | 115kW/156.4cv cont=62kW | fuel=[Elektriciteit] | compatível
  - ✅ DS 3 | variant=J ta=e2*2007/46*0639*32 | 4120x1790x1540 wb=2560 | 115kW/156.4cv cont=62kW | fuel=[Elektriciteit] | compatível
  - ✅ DS 3 | variant=J ta=e2*2007/46*0639*28 | 4120x1790x1540 wb=2560 | 115kW/156.4cv cont=62kW | fuel=[Elektriciteit] | compatível
  - ✅ DS 3 | variant=J ta=e2*2007/46*0639*35 | 4120x1790x1540 wb=2560 | 115kW/156.4cv cont=62kW | fuel=[Elektriciteit] | compatível
  - ✅ DS 3 | variant=J ta=e2*2007/46*0639*27 | 4120x1790x1540 wb=2560 | 115kW/156.4cv cont=62kW | fuel=[Elektriciteit] | compatível
  - ✅ DS 3 | variant=J ta=e2*2007/46*0639*30 | 4120x1790x1540 wb=2560 | 115kW/156.4cv cont=62kW | fuel=[Elektriciteit] | compatível
  - ✅ DS 3 | variant=J ta=e2*2007/46*0639*31 | 4120x1790x1540 wb=2560 | 115kW/156.4cv cont=62kW | fuel=[Elektriciteit] | compatível
  - ✅ DS 3 | variant=J ta=e2*2007/46*0639*29 | 4120x1790x1540 wb=2560 | 115kW/156.4cv cont=62kW | fuel=[Elektriciteit] | compatível
  - ✅ DS 3 | variant=J ta=e2*2007/46*0639*33 | 4120x1790x1540 wb=2560 | 115kW/156.4cv cont=62kW | fuel=[Elektriciteit] | compatível

### kia-ev2-urban — KIA EV2 URBAN [ambiguo]

- Catálogo: 147 cv, EV, dims {"lengthMm":4060,"widthMm":1800,"heightMm":1575,"wheelbaseMm":2565}
- Motivo: 2 famílias compatíveis (2 grupos); falta evidência para escolher variante única
- Query: `merk='KIA' AND handelsbenaming like '%EV2%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (4286 linhas, 6 grupos)
  - ✅ EV2 | variant=F5E12 ta=e4*2018/858*00310*01 | 4060x1800x1580 wb=2570 | 107.8kW/146.6cv cont=35.9kW | fuel=[Elektriciteit] | compatível
  - ✅ EV2 | variant=F4E12 ta=e4*2018/858*00310*01 | 4060x1800x1580 wb=2570 | 107.8kW/146.6cv cont=35.9kW | fuel=[Elektriciteit] | compatível

### kia-ev2-dynamic — KIA EV2 DYNAMIC [conflito]

- Catálogo: 147 cv, EV, dims {"lengthMm":4060,"widthMm":1800,"heightMm":1575,"wheelbaseMm":2565}
- Motivo: existem 6 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV2%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (4286 linhas, 6 grupos)
  - ❌ EV2 | variant=F5E12 ta=e4*2018/858*00310*01 | 4060x1800x1580 wb=2570 | 107.8kW/146.6cv cont=35.9kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DYNAMIC" rdw="EV2"
  - ❌ EV2 | variant=F5E22 ta=e4*2018/858*00310*01 | 4060x1800x1580 wb=2570 | 99.5kW/135.3cv cont=33.2kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DYNAMIC" rdw="EV2"; potência incompatível: catálogo=147cv rdw=135.3cv (99.5kW máx)
  - ❌ EV2 | variant=F4E12 ta=e4*2018/858*00310*01 | 4060x1800x1580 wb=2570 | 107.8kW/146.6cv cont=35.9kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DYNAMIC" rdw="EV2"
  - ❌ EV2 | variant=F4E22 ta=e4*2018/858*00310*01 | 4060x1800x1580 wb=2570 | 99.5kW/135.3cv cont=33.2kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DYNAMIC" rdw="EV2"; potência incompatível: catálogo=147cv rdw=135.3cv (99.5kW máx)
  - ❌ EV2 | variant=F5E22 ta=e4*2018/858*00310*01 | 4070x1800x1590 wb=2570 | 99.5kW/135.3cv cont=33.2kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DYNAMIC" rdw="EV2"; potência incompatível: catálogo=147cv rdw=135.3cv (99.5kW máx)
  - ❌ EV2 | variant=F4E22 ta=e4*2018/858*00310*01 | 4070x1800x1590 wb=2570 | 99.5kW/135.3cv cont=33.2kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DYNAMIC" rdw="EV2"; potência incompatível: catálogo=147cv rdw=135.3cv (99.5kW máx)

### kia-ev2-drive-42-2-kwh — KIA EV2 DRIVE (42,2 KWH) [conflito]

- Catálogo: 147 cv, EV, dims {"lengthMm":4060,"widthMm":1800,"heightMm":1575,"wheelbaseMm":2565}
- Motivo: existem 7 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV2%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (4286 linhas, 7 grupos)
  - ❌ EV2 | variant=F5E12 ta=e4*2018/858*00310*01 | 4060x1800x1580 wb=2570 | 107.8kW/146.6cv cont=35.9kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"
  - ❌ EV2 | variant=F5E22 ta=e4*2018/858*00310*01 | 4060x1800x1580 wb=2570 | 99.5kW/135.3cv cont=33.2kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"; potência incompatível: catálogo=147cv rdw=135.3cv (99.5kW máx)
  - ❌ EV2 | variant=F4E12 ta=e4*2018/858*00310*01 | 4060x1800x1580 wb=2570 | 107.8kW/146.6cv cont=35.9kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"
  - ❌ EV2 | variant=F5E22 ta=e4*2018/858*00310*01 | 4070x1800x1590 wb=2570 | 99.5kW/135.3cv cont=33.2kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"; potência incompatível: catálogo=147cv rdw=135.3cv (99.5kW máx)
  - ❌ EV2 | variant=F4E22 ta=e4*2018/858*00310*01 | 4060x1800x1580 wb=2570 | 99.5kW/135.3cv cont=33.2kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"; potência incompatível: catálogo=147cv rdw=135.3cv (99.5kW máx)
  - ❌ EV2 | variant=F4E22 ta=e4*2018/858*00310*01 | 4070x1800x1590 wb=2570 | 99.5kW/135.3cv cont=33.2kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"; potência incompatível: catálogo=147cv rdw=135.3cv (99.5kW máx)
  - ❌ EV2 | variant=? ta=? | 4060x1800x1580 wb=2570 | 107.8kW/146.6cv cont=35.9kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"

### kia-ev2-drive-61-kwh — KIA EV2 DRIVE (61 KWH) [conflito]

- Catálogo: 136 cv, EV, dims {"lengthMm":4060,"widthMm":1800,"heightMm":1575,"wheelbaseMm":2565}
- Motivo: existem 7 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV2%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (4286 linhas, 7 grupos)
  - ❌ EV2 | variant=F5E12 ta=e4*2018/858*00310*00 | 4060x1800x1580 wb=2570 | 107.8kW/146.6cv cont=35.9kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"; potência incompatível: catálogo=136cv rdw=146.6cv (107.8kW máx)
  - ❌ EV2 | variant=F5E22 ta=e4*2018/858*00310*01 | 4060x1800x1580 wb=2570 | 99.5kW/135.3cv cont=33.2kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"
  - ❌ EV2 | variant=F4E12 ta=e4*2018/858*00310*01 | 4060x1800x1580 wb=2570 | 107.8kW/146.6cv cont=35.9kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"; potência incompatível: catálogo=136cv rdw=146.6cv (107.8kW máx)
  - ❌ EV2 | variant=F5E22 ta=e4*2018/858*00310*01 | 4070x1800x1590 wb=2570 | 99.5kW/135.3cv cont=33.2kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"
  - ❌ EV2 | variant=F4E22 ta=e4*2018/858*00310*01 | 4060x1800x1580 wb=2570 | 99.5kW/135.3cv cont=33.2kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"
  - ❌ EV2 | variant=F4E22 ta=e4*2018/858*00310*01 | 4070x1800x1590 wb=2570 | 99.5kW/135.3cv cont=33.2kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"
  - ❌ EV2 | variant=? ta=? | 4060x1800x1580 wb=2570 | 107.8kW/146.6cv cont=35.9kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV2 DRIVE" rdw="EV2"; potência incompatível: catálogo=136cv rdw=146.6cv (107.8kW máx)

### kia-ev3-drive — KIA EV3 DRIVE [conflito]

- Catálogo: 204 cv, EV, dims {"lengthMm":4300,"widthMm":1850,"heightMm":1560,"wheelbaseMm":2680}
- Motivo: existem 5 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV3%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 5 grupos)
  - ❌ EV3 | variant=F5E22 ta=e6*2018/858*00331*00 | 4300x1850x1560 wb=2680 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV3 DRIVE" rdw="EV3"
  - ❌ EV3 | variant=F5E12 ta=e6*2018/858*00331*00 | 4300x1850x1560 wb=2680 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV3 DRIVE" rdw="EV3"
  - ❌ EV3 | variant=F5E34 ta=e6*2018/858*00331*01 | 4300x1850x1570 wb=2680 | 195kW/265.1cv cont=65kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV3 DRIVE" rdw="EV3"; potência incompatível: catálogo=204cv rdw=265.1cv (195kW máx)
  - ❌ EV3 | variant=? ta=? | 4300x1850x1560 wb=2680 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV3 DRIVE" rdw="EV3"
  - ❌ EV3 | variant=F5E44 ta=e6*2018/858*00331*01 | 4310x1850x1580 wb=2680 | 215kW/292.3cv cont=71.6kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV3 DRIVE" rdw="EV3"; potência incompatível: catálogo=204cv rdw=292.3cv (215kW máx)

### kia-ev3-tech — KIA EV3 TECH [conflito]

- Catálogo: 204 cv, EV, dims {"lengthMm":4300,"widthMm":1850,"heightMm":1560,"wheelbaseMm":2680}
- Motivo: existem 4 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV3%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 4 grupos)
  - ❌ EV3 | variant=F5E22 ta=e6*2018/858*00331*00 | 4300x1850x1560 wb=2680 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV3 TECH" rdw="EV3"
  - ❌ EV3 | variant=F5E12 ta=e6*2018/858*00331*00 | 4300x1850x1560 wb=2680 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV3 TECH" rdw="EV3"
  - ❌ EV3 | variant=F5E34 ta=e6*2018/858*00331*01 | 4300x1850x1570 wb=2680 | 195kW/265.1cv cont=65kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV3 TECH" rdw="EV3"; potência incompatível: catálogo=204cv rdw=265.1cv (195kW máx)
  - ❌ EV3 | variant=F5E44 ta=e6*2018/858*00331*01 | 4310x1850x1580 wb=2680 | 215kW/292.3cv cont=71.6kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV3 TECH" rdw="EV3"; potência incompatível: catálogo=204cv rdw=292.3cv (215kW máx)

### kia-ev3-gt-line — KIA EV3 GT-LINE [conflito]

- Catálogo: 204 cv, EV, dims {"lengthMm":4310,"widthMm":1850,"heightMm":1570,"wheelbaseMm":2680}
- Motivo: existem 4 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV3%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 4 grupos)
  - ❌ EV3 | variant=F5E22 ta=e6*2018/858*00331*00 | 4300x1850x1560 wb=2680 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV3 GT LINE" rdw="EV3"
  - ❌ EV3 | variant=F5E12 ta=e6*2018/858*00331*00 | 4300x1850x1560 wb=2680 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV3 GT LINE" rdw="EV3"
  - ❌ EV3 | variant=F5E34 ta=e6*2018/858*00331*01 | 4300x1850x1570 wb=2680 | 195kW/265.1cv cont=65kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV3 GT LINE" rdw="EV3"; potência incompatível: catálogo=204cv rdw=265.1cv (195kW máx)
  - ❌ EV3 | variant=F5E44 ta=e6*2018/858*00331*01 | 4310x1850x1580 wb=2680 | 215kW/292.3cv cont=71.6kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV3 GT LINE" rdw="EV3"; potência incompatível: catálogo=204cv rdw=292.3cv (215kW máx)

### kia-ev4-drive — KIA EV4 DRIVE [conflito]

- Catálogo: 204 cv, EV, dims {"lengthMm":4430,"widthMm":1860,"heightMm":1485,"wheelbaseMm":2820}
- Motivo: existem 6 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2553 linhas, 6 grupos)
  - ❌ EV4 | variant=F5E22 ta=e5*2018/858*00486*01 | 4450x1860x1490 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 DRIVE" rdw="EV4"
  - ❌ EV4 | variant=F5E22 ta=e5*2018/858*00486*01 | 4430x1860x1490 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 DRIVE" rdw="EV4"
  - ❌ EV4 | variant=F5E12 ta=e5*2018/858*00486*00 | 4430x1860x1490 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 DRIVE" rdw="EV4"
  - ❌ EV4 | variant=F4E22 ta=e5*2018/858*00469*00 | 4730x1860x1480 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 DRIVE" rdw="EV4"
  - ❌ EV4 | variant=F5E44 ta=e5*2018/858*00486*01 | 4450x1860x1500 wb=2820 | 215kW/292.3cv cont=71.6kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 DRIVE" rdw="EV4"; potência incompatível: catálogo=204cv rdw=292.3cv (215kW máx)
  - ❌ EV4 | variant=F5E34 ta=e5*2018/858*00486*01 | 4430x1860x1490 wb=2820 | 195kW/265.1cv cont=65kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 DRIVE" rdw="EV4"; potência incompatível: catálogo=204cv rdw=265.1cv (195kW máx)

### kia-ev4-tech — KIA EV4 TECH [conflito]

- Catálogo: 204 cv, EV, dims {"lengthMm":4430,"widthMm":1860,"heightMm":1485,"wheelbaseMm":2820}
- Motivo: existem 7 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2553 linhas, 7 grupos)
  - ❌ EV4 | variant=F5E22 ta=e5*2018/858*00486*00 | 4450x1860x1490 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 TECH" rdw="EV4"
  - ❌ EV4 | variant=F5E22 ta=e5*2018/858*00486*00 | 4430x1860x1490 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 TECH" rdw="EV4"
  - ❌ EV4 | variant=F5E12 ta=e5*2018/858*00486*00 | 4430x1860x1490 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 TECH" rdw="EV4"
  - ❌ EV4 | variant=F4E22 ta=e5*2018/858*00469*00 | 4730x1860x1480 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 TECH" rdw="EV4"
  - ❌ EV4 | variant=F5E44 ta=e5*2018/858*00486*01 | 4450x1860x1500 wb=2820 | 215kW/292.3cv cont=71.6kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 TECH" rdw="EV4"; potência incompatível: catálogo=204cv rdw=292.3cv (215kW máx)
  - ❌ EV4 | variant=F5E34 ta=e5*2018/858*00486*01 | 4430x1860x1490 wb=2820 | 195kW/265.1cv cont=65kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 TECH" rdw="EV4"; potência incompatível: catálogo=204cv rdw=265.1cv (195kW máx)
  - ❌ EV4 | variant=F5E34 ta=e5*2018/858*00486*01 | 4450x1860x1490 wb=2820 | 195kW/265.1cv cont=65kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 TECH" rdw="EV4"; potência incompatível: catálogo=204cv rdw=265.1cv (195kW máx)

### kia-ev4-gt-line — KIA EV4 GT-LINE [conflito]

- Catálogo: 204 cv, EV, dims {"lengthMm":4430,"widthMm":1860,"heightMm":1485,"wheelbaseMm":2820}
- Motivo: existem 6 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2553 linhas, 6 grupos)
  - ❌ EV4 | variant=F5E22 ta=e5*2018/858*00486*00 | 4450x1860x1490 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 GT LINE" rdw="EV4"
  - ❌ EV4 | variant=F5E22 ta=e5*2018/858*00486*00 | 4430x1860x1490 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 GT LINE" rdw="EV4"
  - ❌ EV4 | variant=F5E12 ta=e5*2018/858*00486*00 | 4430x1860x1490 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 GT LINE" rdw="EV4"
  - ❌ EV4 | variant=F4E22 ta=e5*2018/858*00469*00 | 4730x1860x1480 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 GT LINE" rdw="EV4"
  - ❌ EV4 | variant=F5E34 ta=e5*2018/858*00486*01 | 4430x1860x1490 wb=2820 | 195kW/265.1cv cont=65kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 GT LINE" rdw="EV4"; potência incompatível: catálogo=204cv rdw=265.1cv (195kW máx)
  - ❌ EV4 | variant=F5E44 ta=e5*2018/858*00486*01 | 4450x1860x1500 wb=2820 | 215kW/292.3cv cont=71.6kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 GT LINE" rdw="EV4"; potência incompatível: catálogo=204cv rdw=292.3cv (215kW máx)

### kia-ev4-fastback-gt-line — KIA EV4 FASTBACK GT-LINE [conflito]

- Catálogo: 204 cv, EV, dims {"lengthMm":4730,"widthMm":1860,"heightMm":1480,"wheelbaseMm":2820}
- Motivo: existem 7 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2553 linhas, 7 grupos)
  - ❌ EV4 | variant=F5E22 ta=e5*2018/858*00486*00 | 4450x1860x1490 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 FASTBACK GT" rdw="EV4"
  - ❌ EV4 | variant=F5E22 ta=e5*2018/858*00486*00 | 4430x1860x1490 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 FASTBACK GT" rdw="EV4"
  - ❌ EV4 | variant=F5E12 ta=e5*2018/858*00486*00 | 4430x1860x1490 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 FASTBACK GT" rdw="EV4"
  - ❌ EV4 | variant=F4E22 ta=e5*2018/858*00469*00 | 4730x1860x1480 wb=2820 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 FASTBACK GT" rdw="EV4"
  - ❌ EV4 | variant=F5E34 ta=e5*2018/858*00486*01 | 4430x1860x1490 wb=2820 | 195kW/265.1cv cont=65kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 FASTBACK GT" rdw="EV4"; potência incompatível: catálogo=204cv rdw=265.1cv (195kW máx)
  - ❌ EV4 | variant=F5E44 ta=e5*2018/858*00486*01 | 4450x1860x1500 wb=2820 | 215kW/292.3cv cont=71.6kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 FASTBACK GT" rdw="EV4"; potência incompatível: catálogo=204cv rdw=292.3cv (215kW máx)
  - ❌ EV4 | variant=F5E34 ta=e5*2018/858*00486*01 | 4450x1860x1490 wb=2820 | 195kW/265.1cv cont=65kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV4 FASTBACK GT" rdw="EV4"; potência incompatível: catálogo=204cv rdw=265.1cv (195kW máx)

### kia-ev5-tech — KIA EV5 TECH [conflito]

- Catálogo: 218 cv, EV, dims {"lengthMm":4610,"widthMm":1875,"heightMm":1680,"wheelbaseMm":2750}
- Motivo: existem 3 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 3 grupos)
  - ❌ EV5 | variant=F5E12 ta=e4*2018/858*00284*00 | 4610x1880x1680 wb=2750 | 160kW/217.5cv cont=53.3kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV5 TECH" rdw="EV5"
  - ❌ EV5 | variant=F5E24 ta=e4*2018/858*00284*01 | 4610x1880x1680 wb=2750 | 195kW/265.1cv cont=65kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV5 TECH" rdw="EV5"; potência incompatível: catálogo=218cv rdw=265.1cv (195kW máx)
  - ❌ EV5 | variant=F5E34 ta=e4*2018/858*00284*01 | 4610x1880x1680 wb=2750 | 225kW/305.9cv cont=75kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV5 TECH" rdw="EV5"; potência incompatível: catálogo=218cv rdw=305.9cv (225kW máx)

### kia-ev5-gt-line — KIA EV5 GT-LINE [conflito]

- Catálogo: 218 cv, EV, dims {"lengthMm":4610,"widthMm":1875,"heightMm":1680,"wheelbaseMm":2750}
- Motivo: existem 4 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 4 grupos)
  - ❌ EV5 | variant=F5E12 ta=e4*2018/858*00284*01 | 4610x1880x1680 wb=2750 | 160kW/217.5cv cont=53.3kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV5 GT LINE" rdw="EV5"
  - ❌ EV5 | variant=F5E24 ta=e4*2018/858*00284*01 | 4610x1880x1680 wb=2750 | 195kW/265.1cv cont=65kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV5 GT LINE" rdw="EV5"; potência incompatível: catálogo=218cv rdw=265.1cv (195kW máx)
  - ❌ EV5 | variant=F5E34 ta=e4*2018/858*00284*01 | 4610x1880x1680 wb=2750 | 225kW/305.9cv cont=75kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV5 GT LINE" rdw="EV5"; potência incompatível: catálogo=218cv rdw=305.9cv (225kW máx)
  - ❌ EV5 | variant=? ta=? | 4620x1880x1720 wb=2750 | ?kW/?cv cont=88.4kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV5 GT LINE" rdw="EV5"

### kia-ev6-tech — KIA EV6 TECH [conflito]

- Catálogo: 229 cv, EV, dims {"lengthMm":4695,"widthMm":1880,"heightMm":1550,"wheelbaseMm":2900}
- Motivo: existem 13 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV6%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 13 grupos)
  - ❌ EV6 | variant=F5E22 ta=e9*2018/858*11073*04 | 4680x1880x1550 wb=2900 | 168.1kW/228.6cv cont=56kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 TECH" rdw="EV6"
  - ❌ EV6 | variant=F5E12 ta=e9*2018/858*11073*03 | 4680x1880x1550 wb=2900 | 124.9kW/169.8cv cont=42kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 TECH" rdw="EV6"; potência incompatível: catálogo=229cv rdw=169.8cv (124.9kW máx)
  - ❌ EV6 | variant=F5E22 ta=e9*2018/858*11073*06 | 4700x1880x1550 wb=2900 | 168.1kW/228.6cv cont=56kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 TECH" rdw="EV6"
  - ❌ EV6 | variant=F5E44 ta=e9*2018/858*11073*03 | 4680x1880x1550 wb=2900 | 239.3kW/325.4cv cont=81kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 TECH" rdw="EV6"; potência incompatível: catálogo=229cv rdw=325.4cv (239.3kW máx)
  - ❌ EV6 | variant=F5E12 ta=e9*2018/858*11073*05 | 4700x1880x1550 wb=2900 | 124.9kW/169.8cv cont=42kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 TECH" rdw="EV6"; potência incompatível: catálogo=229cv rdw=169.8cv (124.9kW máx)
  - ❌ EV6 | variant=F5E54 ta=e9*2018/858*11073*03 | 4680x1880x1550 wb=2900 | 430kW/584.6cv cont=143kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 TECH" rdw="EV6"; potência incompatível: catálogo=229cv rdw=584.6cv (430kW máx)
  - ❌ EV6 | variant=F5E44 ta=e9*2018/858*11073*06 | 4700x1880x1550 wb=2900 | 239.3kW/325.4cv cont=81kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 TECH" rdw="EV6"; potência incompatível: catálogo=229cv rdw=325.4cv (239.3kW máx)
  - ❌ EV6 | variant=F5E54 ta=e9*2018/858*11073*04 | 4700x1890x1550 wb=2900 | 430kW/584.6cv cont=143kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 TECH" rdw="EV6"; potência incompatível: catálogo=229cv rdw=584.6cv (430kW máx)
  - ❌ EV6 | variant=F5E64 ta=e9*2018/858*11073*06 | 4700x1890x1550 wb=2900 | 478kW/649.9cv cont=158.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 TECH" rdw="EV6"; potência incompatível: catálogo=229cv rdw=649.9cv (478kW máx)
  - ❌ EV6 | variant=F5E22 ta=e9*2018/858*11073*00 | 4700x1890x1550 wb=2900 | 168.1kW/228.6cv cont=56kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 TECH" rdw="EV6"
  - ❌ EV6 | variant=? ta=? | 4680x1880x1550 wb=2900 | 124.9kW/169.8cv cont=42kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 TECH" rdw="EV6"; potência incompatível: catálogo=229cv rdw=169.8cv (124.9kW máx)
  - ❌ EV6 | variant=F5E44 ta=e9*2018/858*11073*00 | 4700x1890x1550 wb=2900 | 165.4kW/224.9cv cont=56kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 TECH" rdw="EV6"; potência incompatível: catálogo=229cv rdw=224.9cv (165.4kW máx)

### kia-ev6-gt-line — KIA EV6 GT-LINE [conflito]

- Catálogo: 229 cv, EV, dims {"lengthMm":4695,"widthMm":1890,"heightMm":1550,"wheelbaseMm":2900}
- Motivo: existem 12 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV6%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 12 grupos)
  - ❌ EV6 | variant=F5E22 ta=e9*2018/858*11073*00 | 4680x1880x1550 wb=2900 | 168.1kW/228.6cv cont=56kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT LINE" rdw="EV6"
  - ❌ EV6 | variant=F5E12 ta=e9*2018/858*11073*03 | 4680x1880x1550 wb=2900 | 124.9kW/169.8cv cont=42kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT LINE" rdw="EV6"; potência incompatível: catálogo=229cv rdw=169.8cv (124.9kW máx)
  - ❌ EV6 | variant=F5E22 ta=e9*2018/858*11073*06 | 4700x1880x1550 wb=2900 | 168.1kW/228.6cv cont=56kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT LINE" rdw="EV6"
  - ❌ EV6 | variant=F5E44 ta=e9*2018/858*11073*03 | 4680x1880x1550 wb=2900 | 239.3kW/325.4cv cont=81kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT LINE" rdw="EV6"; potência incompatível: catálogo=229cv rdw=325.4cv (239.3kW máx)
  - ❌ EV6 | variant=F5E12 ta=e9*2018/858*11073*05 | 4700x1880x1550 wb=2900 | 124.9kW/169.8cv cont=42kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT LINE" rdw="EV6"; potência incompatível: catálogo=229cv rdw=169.8cv (124.9kW máx)
  - ❌ EV6 | variant=F5E54 ta=e9*2018/858*11073*03 | 4680x1880x1550 wb=2900 | 430kW/584.6cv cont=143kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT LINE" rdw="EV6"; potência incompatível: catálogo=229cv rdw=584.6cv (430kW máx)
  - ❌ EV6 | variant=F5E44 ta=e9*2018/858*11073*07 | 4700x1880x1550 wb=2900 | 239.3kW/325.4cv cont=81kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT LINE" rdw="EV6"; potência incompatível: catálogo=229cv rdw=325.4cv (239.3kW máx)
  - ❌ EV6 | variant=F5E54 ta=e9*2018/858*11073*04 | 4700x1890x1550 wb=2900 | 430kW/584.6cv cont=143kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT LINE" rdw="EV6"; potência incompatível: catálogo=229cv rdw=584.6cv (430kW máx)
  - ❌ EV6 | variant=F5E64 ta=e9*2018/858*11073*06 | 4700x1890x1550 wb=2900 | 478kW/649.9cv cont=158.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT LINE" rdw="EV6"; potência incompatível: catálogo=229cv rdw=649.9cv (478kW máx)
  - ❌ EV6 | variant=F5E22 ta=e9*2018/858*11073*00 | 4700x1890x1550 wb=2900 | 168.1kW/228.6cv cont=56kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT LINE" rdw="EV6"
  - ❌ EV6 | variant=? ta=? | 4680x1880x1550 wb=2900 | 124.9kW/169.8cv cont=42kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT LINE" rdw="EV6"; potência incompatível: catálogo=229cv rdw=169.8cv (124.9kW máx)
  - ❌ EV6 GT | variant=F5E64 ta=e9*2018/858*11073*06 | 4700x1890x1550 wb=2900 | 175kW/237.9cv cont=57.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT LINE" rdw="EV6 GT"; potência incompatível: catálogo=229cv rdw=237.9cv (175kW máx)

### kia-ev6-gt-awd — KIA EV6 GT AWD [conflito]

- Catálogo: 650 cv, EV, dims {"lengthMm":4695,"widthMm":1890,"heightMm":1545,"wheelbaseMm":2900}
- Motivo: existem 12 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV6%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 12 grupos)
  - ❌ EV6 | variant=F5E22 ta=e9*2018/858*11073*03 | 4680x1880x1550 wb=2900 | 168.1kW/228.6cv cont=56kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT" rdw="EV6"; potência incompatível: catálogo=650cv rdw=228.6cv (168.1kW máx)
  - ❌ EV6 | variant=F5E12 ta=e9*2018/858*11073*04 | 4680x1880x1550 wb=2900 | 124.9kW/169.8cv cont=42kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT" rdw="EV6"; potência incompatível: catálogo=650cv rdw=169.8cv (124.9kW máx)
  - ❌ EV6 | variant=F5E22 ta=e9*2018/858*11073*06 | 4700x1880x1550 wb=2900 | 168.1kW/228.6cv cont=56kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT" rdw="EV6"; potência incompatível: catálogo=650cv rdw=228.6cv (168.1kW máx)
  - ❌ EV6 | variant=F5E44 ta=e9*2018/858*11073*03 | 4680x1880x1550 wb=2900 | 239.3kW/325.4cv cont=81kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT" rdw="EV6"; potência incompatível: catálogo=650cv rdw=325.4cv (239.3kW máx)
  - ❌ EV6 | variant=F5E12 ta=e9*2018/858*11073*05 | 4700x1880x1550 wb=2900 | 124.9kW/169.8cv cont=42kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT" rdw="EV6"; potência incompatível: catálogo=650cv rdw=169.8cv (124.9kW máx)
  - ❌ EV6 | variant=F5E54 ta=e9*2018/858*11073*03 | 4680x1880x1550 wb=2900 | 430kW/584.6cv cont=143kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT" rdw="EV6"; potência incompatível: catálogo=650cv rdw=584.6cv (430kW máx)
  - ❌ EV6 | variant=F5E44 ta=e9*2018/858*11073*06 | 4700x1880x1550 wb=2900 | 239.3kW/325.4cv cont=81kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT" rdw="EV6"; potência incompatível: catálogo=650cv rdw=325.4cv (239.3kW máx)
  - ❌ EV6 | variant=F5E54 ta=e9*2018/858*11073*04 | 4700x1890x1550 wb=2900 | 430kW/584.6cv cont=143kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT" rdw="EV6"; potência incompatível: catálogo=650cv rdw=584.6cv (430kW máx)
  - ❌ EV6 | variant=F5E64 ta=e9*2018/858*11073*06 | 4700x1890x1550 wb=2900 | 478kW/649.9cv cont=158.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT" rdw="EV6"
  - ❌ EV6 | variant=F5E22 ta=e9*2018/858*11073*00 | 4700x1890x1550 wb=2900 | 168.1kW/228.6cv cont=56kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT" rdw="EV6"; potência incompatível: catálogo=650cv rdw=228.6cv (168.1kW máx)
  - ❌ EV6 | variant=? ta=? | 4680x1880x1550 wb=2900 | 124.9kW/169.8cv cont=42kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT" rdw="EV6"; potência incompatível: catálogo=650cv rdw=169.8cv (124.9kW máx)
  - ❌ EV6 | variant=F5E44 ta=e9*2018/858*11073*00 | 4700x1890x1550 wb=2900 | 165.4kW/224.9cv cont=56kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV6 GT" rdw="EV6"; potência incompatível: catálogo=650cv rdw=224.9cv (165.4kW máx)

### kia-ev9-gt-line — KIA EV9 GT-LINE [conflito]

- Catálogo: 385 cv, EV, dims {"lengthMm":5010,"widthMm":1980,"heightMm":1780,"wheelbaseMm":3100}
- Motivo: existem 11 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%EV9%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2626 linhas, 11 grupos)
  - ❌ EV9 | variant=F7E34 ta=e4*2018/858*00178*02 | 5020x1980x1780 wb=3100 | 282.6kW/384.2cv cont=113kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV9 GT LINE" rdw="EV9"
  - ❌ EV9 | variant=F7E12 ta=e4*2018/858*00178*02 | 5010x1980x1760 wb=3100 | 149.5kW/203.3cv cont=53kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV9 GT LINE" rdw="EV9"; potência incompatível: catálogo=385cv rdw=203.3cv (149.5kW máx)
  - ❌ EV9 | variant=F6E34 ta=e4*2018/858*00178*02 | 5020x1980x1780 wb=3100 | 282.6kW/384.2cv cont=113kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV9 GT LINE" rdw="EV9"
  - ❌ EV9 | variant=F7E42 ta=e4*2018/858*00178*04 | 5010x1980x1760 wb=3100 | 160kW/217.5cv cont=53kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV9 GT LINE" rdw="EV9"; potência incompatível: catálogo=385cv rdw=217.5cv (160kW máx)
  - ❌ EV9 | variant=F7E24 ta=e4*2018/858*00178*05 | 5010x1980x1760 wb=3100 | 282.6kW/384.2cv cont=100kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV9 GT LINE" rdw="EV9"
  - ❌ EV9 | variant=F7E24 ta=e4*2018/858*00178*00 | 5020x1980x1780 wb=3100 | 282.6kW/384.2cv cont=100kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV9 GT LINE" rdw="EV9"
  - ❌ EV9 | variant=F6E54 ta=e4*2018/858*00178*04 | 5020x1980x1780 wb=3100 | 374kW/508.5cv cont=124kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV9 GT LINE" rdw="EV9"; potência incompatível: catálogo=385cv rdw=508.5cv (374kW máx)
  - ❌ EV9 | variant=F7E54 ta=e4*2018/858*00178*04 | 5020x1980x1780 wb=3100 | 374kW/508.5cv cont=124kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV9 GT LINE" rdw="EV9"; potência incompatível: catálogo=385cv rdw=508.5cv (374kW máx)
  - ❌ EV9 | variant=? ta=? | 5020x1980x1780 wb=3100 | 282.6kW/384.2cv cont=113kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV9 GT LINE" rdw="EV9"
  - ❌ EV9 | variant=? ta=? | 5020x1980x1780 wb=3110 | 113kW/153.6cv cont=?kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV9 GT LINE" rdw="EV9"; potência incompatível: catálogo=385cv rdw=153.6cv (113kW máx)
  - ❌ EV9 | variant=? ta=? | 5010x1980x1760 wb=3100 | 149.5kW/203.3cv cont=53kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="EV9 GT LINE" rdw="EV9"; potência incompatível: catálogo=385cv rdw=203.3cv (149.5kW máx)

### kia-k4-tech — KIA K4 TECH [conflito]

- Catálogo: 115 cv, Petrol, dims {"lengthMm":4440,"widthMm":1850,"heightMm":1435,"wheelbaseMm":2720}
- Motivo: existem 4 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%K4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (479 linhas, 4 grupos)
  - ❌ K4 | variant=C5P22 ta=e4*2018/858*00261*02 | 4700x1850x1440 wb=2720 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="K4 TECH" rdw="K4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ K4 | variant=B5P22 ta=e4*2018/858*00261*02 | 4440x1850x1440 wb=2720 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="K4 TECH" rdw="K4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ K4 | variant=C5P32 ta=e4*2018/858*00261*02 | 4700x1850x1440 wb=2720 | 132.4kW/180cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="K4 TECH" rdw="K4"; potência incompatível: catálogo=115cv rdw=180.0cv (132.4kW máx)
  - ❌ K4 | variant=B5P32 ta=e4*2018/858*00261*03 | 4440x1850x1440 wb=2720 | 132.4kW/180cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="K4 TECH" rdw="K4"; potência incompatível: catálogo=115cv rdw=180.0cv (132.4kW máx)

### kia-k4-gt-line — KIA K4 GT-LINE [conflito]

- Catálogo: 115 cv, Petrol, dims {"lengthMm":4440,"widthMm":1850,"heightMm":1435,"wheelbaseMm":2720}
- Motivo: existem 4 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%K4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (479 linhas, 4 grupos)
  - ❌ K4 | variant=C5P22 ta=e4*2018/858*00261*02 | 4700x1850x1440 wb=2720 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="K4 GT LINE" rdw="K4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ K4 | variant=B5P22 ta=e4*2018/858*00261*02 | 4440x1850x1440 wb=2720 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="K4 GT LINE" rdw="K4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ K4 | variant=C5P32 ta=e4*2018/858*00261*02 | 4700x1850x1440 wb=2720 | 132.4kW/180cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="K4 GT LINE" rdw="K4"; potência incompatível: catálogo=115cv rdw=180.0cv (132.4kW máx)
  - ❌ K4 | variant=B5P32 ta=e4*2018/858*00261*03 | 4440x1850x1440 wb=2720 | 132.4kW/180cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="K4 GT LINE" rdw="K4"; potência incompatível: catálogo=115cv rdw=180.0cv (132.4kW máx)

### kia-k4-sw-tech-6-mt-fwd — KIA K4 SW TECH (6 MT FWD) [conflito]

- Catálogo: 115 cv, Petrol, dims {"lengthMm":4695,"widthMm":1850,"heightMm":1435,"wheelbaseMm":2720}
- Motivo: existem 4 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%K4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (479 linhas, 4 grupos)
  - ❌ K4 | variant=C5P22 ta=e4*2018/858*00261*02 | 4700x1850x1440 wb=2720 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="K4 SW TECH" rdw="K4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ K4 | variant=B5P22 ta=e4*2018/858*00261*02 | 4440x1850x1440 wb=2720 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="K4 SW TECH" rdw="K4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ K4 | variant=C5P32 ta=e4*2018/858*00261*02 | 4700x1850x1440 wb=2720 | 132.4kW/180cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="K4 SW TECH" rdw="K4"; potência incompatível: catálogo=115cv rdw=180.0cv (132.4kW máx)
  - ❌ K4 | variant=B5P32 ta=e4*2018/858*00261*03 | 4440x1850x1440 wb=2720 | 132.4kW/180cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="K4 SW TECH" rdw="K4"; potência incompatível: catálogo=115cv rdw=180.0cv (132.4kW máx)

### kia-k4-sw-tech-7-dct-fwd — KIA K4 SW TECH (7 DCT FWD) [conflito]

- Catálogo: 115 cv, Petrol, dims {"lengthMm":4695,"widthMm":1850,"heightMm":1435,"wheelbaseMm":2720}
- Motivo: existem 4 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%K4%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (479 linhas, 4 grupos)
  - ❌ K4 | variant=C5P22 ta=e4*2018/858*00261*02 | 4700x1850x1440 wb=2720 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="K4 SW TECH" rdw="K4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ K4 | variant=B5P22 ta=e4*2018/858*00261*02 | 4440x1850x1440 wb=2720 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="K4 SW TECH" rdw="K4"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ K4 | variant=C5P32 ta=e4*2018/858*00261*02 | 4700x1850x1440 wb=2720 | 132.4kW/180cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="K4 SW TECH" rdw="K4"; potência incompatível: catálogo=115cv rdw=180.0cv (132.4kW máx)
  - ❌ K4 | variant=B5P32 ta=e4*2018/858*00261*03 | 4440x1850x1440 wb=2720 | 132.4kW/180cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="K4 SW TECH" rdw="K4"; potência incompatível: catálogo=115cv rdw=180.0cv (132.4kW máx)

### kia-niro-hev-tech — KIA NIRO HEV TECH [ambiguo]

- Catálogo: 138 cv, HEV, dims {"lengthMm":4420,"widthMm":1825,"heightMm":1545,"wheelbaseMm":2720}
- Motivo: 36 famílias compatíveis (42 grupos); falta evidência para escolher variante única
- Query: `merk='KIA' AND handelsbenaming like '%NIRO%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 42 grupos)
  - ✅ NIRO | variant=C5P11 ta=e9*2018/858*11241*03 | 4420x1830x1550 wb=2720 | 68.5kW/93.1cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ NIRO | variant=C5E11 ta=e9*2018/858*11241*01 | 4420x1830x1570 wb=2720 | 150kW/203.9cv cont=50kW | fuel=[Elektriciteit] | compatível
  - ✅ NIRO | variant=C5E11 ta=e4*2007/46*1139*09 | 4380x1810x1560 wb=2700 | 150kW/203.9cv cont=29kW | fuel=[Elektriciteit] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ NIRO | variant=C5P11 ta=e4*2007/46*1139*09 | 4360x1810x1540 wb=2700 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ NIRO | variant=C5P11 ta=e4*2007/46*1139*01 | 4360x1810x1540 wb=2700 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ NIRO | variant=C5P11 ta=e4*2007/46*1139*08 | 4360x1810x1540 wb=2700 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ NIRO | variant=C5P11 ta=e4*2007/46*1139*03 | 4360x1810x1540 wb=2700 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ NIRO | variant=C5E11 ta=e4*2007/46*1139*10 | 4380x1810x1560 wb=2700 | 150kW/203.9cv cont=29kW | fuel=[Elektriciteit] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ NIRO | variant=C5P11 ta=e4*2007/46*1139*10 | 4360x1810x1540 wb=2700 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ NIRO | variant=C5P11 ta=e4*2007/46*1139*06 | 4360x1810x1540 wb=2700 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ NIRO | variant=C5E11 ta=e4*2007/46*1139*08 | 4380x1810x1560 wb=2700 | 150kW/203.9cv cont=29kW | fuel=[Elektriciteit] | dimensões em conflito (>10mm em todos os campos comparados); aviso: dimensões não confirmam (possível outra geração/variante)
  - ✅ NIRO | variant=C5P21 ta=e9*2018/858*11241*00 | 4420x1830x1550 wb=2720 | 77.2kW/105cv cont=20.7kW | fuel=[Benzine,Elektriciteit] | compatível

### kia-picanto-urban — KIA PICANTO URBAN [ambiguo]

- Catálogo: 68 cv, Petrol, dims {"lengthMm":3605,"widthMm":1595,"heightMm":1485,"wheelbaseMm":2400}
- Motivo: 65 famílias compatíveis (66 grupos); falta evidência para escolher variante única
- Query: `merk='KIA' AND handelsbenaming like '%PICANTO%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 112 grupos)
  - ✅ PICANTO | variant=F4P21 ta=e11*2007/46*3848*02 | 3600x1600x1490 wb=2400 | 49.3kW/67cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ PICANTO | variant=F4P21 ta=e5*2007/46*1078*00 | 3600x1600x1490 wb=2400 | 49.3kW/67cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ PICANTO | variant=F4P81 ta=e5*2007/46*1078*07 | 3600x1600x1490 wb=2400 | 49.3kW/67cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ PICANTO | variant=F5P61 ta=e4*2007/46*0256*13 | 3600x1600x1480 wb=2390 | 48.5kW/65.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ PICANTO | variant=F4P11 ta=e5*2007/46*1078*11 | 3610x1600x1490 wb=2400 | 50kW/68cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ PICANTO | variant=F4P21 ta=e4*2007/46*0256*14 | 3600x1600x1480 wb=2390 | 48.5kW/65.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ PICANTO | variant=F4P21 ta=e11*2007/46*3848*01 | 3600x1600x1490 wb=2400 | 49.3kW/67cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ PICANTO | variant=F4P71 ta=e5*2007/46*1078*04 | 3600x1600x1490 wb=2400 | 49.3kW/67cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ PICANTO | variant=F4P21 ta=e4*2007/46*0256*16 | 3600x1600x1480 wb=2390 | 48.5kW/65.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ PICANTO | variant=F5P81 ta=e5*2007/46*1078*07 | 3600x1600x1490 wb=2400 | 49.3kW/67cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ PICANTO | variant=F4P11 ta=e5*2007/46*1078*12 | 3610x1600x1490 wb=2400 | 50kW/68cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ PICANTO | variant=F5P21 ta=e11*2007/46*3848*01 | 3600x1600x1490 wb=2400 | 49.3kW/67cv cont=?kW | fuel=[Benzine] | compatível

### kia-pv5-cargo-l1h1-medium-range — KIA PV5 CARGO L1H1 MEDIUM RANGE [conflito]

- Catálogo: 122 cv, EV, dims {"lengthMm":4495,"widthMm":1895,"heightMm":1899,"wheelbaseMm":2995}
- Motivo: existem 20 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%PV5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2785 linhas, 20 grupos)
  - ❌ PV5 | variant=L2E22 ta=e6*2018/858*00361*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=F5E22 ta=e6*2018/858*00360*01 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=L2E12 ta=e6*2018/858*00361*02 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=L3E22 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=F7E22 ta=e6*2018/858*00360*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=S2E22 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 CREWCAB | variant=L2E22 ta=e4*KS18/858*00073*00 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5 CREWCAB"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 CREWCAB | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5 CREWCAB"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=F5E12 ta=e6*2018/858*00360*00 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=S2E12 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=? ta=? | 4980x1920x2010 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"

### kia-pv5-cargo-l1h1-long-range — KIA PV5 CARGO L1H1 LONG RANGE [conflito]

- Catálogo: 163 cv, EV, dims {"lengthMm":4495,"widthMm":1895,"heightMm":1899,"wheelbaseMm":2995}
- Motivo: existem 17 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%PV5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2785 linhas, 17 grupos)
  - ❌ PV5 | variant=L2E22 ta=e6*2018/858*00361*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=F5E22 ta=e6*2018/858*00360*01 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=L2E12 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 | variant=L3E22 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 CREWCAB | variant=L2E22 ta=e4*KS18/858*00073*00 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5 CREWCAB"
  - ❌ PV5 | variant=F7E22 ta=e6*2018/858*00360*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=S2E22 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 CREWCAB | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5 CREWCAB"
  - ❌ PV5 | variant=F5E12 ta=e6*2018/858*00360*02 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5CC | variant=? ta=? | 5040x2020x2710 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5CC"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 | variant=S2E12 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)

### kia-pv5-cargo-l2h1-medium-range — KIA PV5 CARGO L2H1 MEDIUM RANGE [conflito]

- Catálogo: 122 cv, EV, dims {"lengthMm":4695,"widthMm":1895,"heightMm":1899,"wheelbaseMm":2995}
- Motivo: existem 18 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%PV5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2785 linhas, 18 grupos)
  - ❌ PV5 | variant=L2E22 ta=e6*2018/858*00361*00 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=F5E22 ta=e6*2018/858*00360*01 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=L2E12 ta=e6*2018/858*00361*02 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=L3E22 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 CREWCAB | variant=L2E22 ta=e4*KS18/858*00073*00 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5 CREWCAB"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=F7E22 ta=e6*2018/858*00360*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=F5E12 ta=e6*2018/858*00360*00 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=S2E22 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 CREWCAB | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5 CREWCAB"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=? ta=? | 5010x1900x2000 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5CC | variant=? ta=? | 5040x2020x2720 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5CC"

### kia-pv5-cargo-l2h1-long-range — KIA PV5 CARGO L2H1 LONG RANGE [conflito]

- Catálogo: 163 cv, EV, dims {"lengthMm":4695,"widthMm":1895,"heightMm":1899,"wheelbaseMm":2995}
- Motivo: existem 20 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%PV5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2785 linhas, 20 grupos)
  - ❌ PV5 | variant=L2E22 ta=e6*2018/858*00361*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=F5E22 ta=e6*2018/858*00360*01 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=L2E12 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 | variant=L3E22 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=S2E22 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=F7E22 ta=e6*2018/858*00360*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 CREWCAB | variant=L2E22 ta=e4*KS18/858*00073*00 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5 CREWCAB"
  - ❌ PV5 | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=F5E12 ta=e6*2018/858*00360*01 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 CREWCAB | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5 CREWCAB"
  - ❌ PV5 | variant=? ta=? | 5000x1900x2010 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 | variant=? ta=? | 5050x1920x1980 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)

### kia-pv5-cargo-l2h2-long-range — KIA PV5 CARGO L2H2 LONG RANGE [conflito]

- Catálogo: 163 cv, EV, dims {"lengthMm":4695,"widthMm":1895,"heightMm":2200,"wheelbaseMm":2995}
- Motivo: existem 17 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%PV5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2785 linhas, 17 grupos)
  - ❌ PV5 | variant=L2E22 ta=e6*2018/858*00361*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=F5E22 ta=e6*2018/858*00360*01 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=L2E12 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 | variant=L3E22 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=F7E22 ta=e6*2018/858*00360*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 CREWCAB | variant=L2E22 ta=e4*KS18/858*00073*00 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5 CREWCAB"
  - ❌ PV5 | variant=S2E22 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 CREWCAB | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5 CREWCAB"
  - ❌ PV5 | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=F5E12 ta=e6*2018/858*00360*02 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 | variant=S2E12 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5CC | variant=? ta=? | 5040x2020x2710 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5CC"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)

### kia-pv5-cargo-l2-long-range — KIA PV5 CARGO L2 LONG RANGE [conflito]

- Catálogo: 163 cv, EV, dims {"lengthMm":4610,"widthMm":1895,"heightMm":1935,"wheelbaseMm":2995}
- Motivo: existem 17 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%PV5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2785 linhas, 17 grupos)
  - ❌ PV5 | variant=L2E22 ta=e6*2018/858*00361*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=F5E22 ta=e6*2018/858*00360*01 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=L2E12 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 | variant=L3E22 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=F7E22 ta=e6*2018/858*00360*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 CREWCAB | variant=L2E22 ta=e4*KS18/858*00073*00 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5 CREWCAB"
  - ❌ PV5 | variant=S2E22 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 CREWCAB | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5 CREWCAB"
  - ❌ PV5 | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=F5E12 ta=e6*2018/858*00360*01 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 | variant=? ta=? | 4700x1900x1930 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"
  - ❌ PV5 | variant=S2E12 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 CARGO" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)

### kia-pv5-passenger-l2h1-medium-range — KIA PV5 PASSENGER L2H1 MEDIUM RANGE [conflito]

- Catálogo: 122 cv, EV, dims {"lengthMm":4695,"widthMm":1895,"heightMm":1899,"wheelbaseMm":2995}
- Motivo: existem 19 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%PV5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2785 linhas, 19 grupos)
  - ❌ PV5 | variant=L2E22 ta=e6*2018/858*00361*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=F5E22 ta=e6*2018/858*00360*00 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=L2E12 ta=e6*2018/858*00361*00 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=L3E22 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=S2E22 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=F7E22 ta=e6*2018/858*00360*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 CREWCAB | variant=L2E22 ta=e4*KS18/858*00073*00 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER" rdw="PV5 CREWCAB"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=F5E12 ta=e6*2018/858*00360*01 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER" rdw="PV5"
  - ❌ PV5 CREWCAB | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER" rdw="PV5 CREWCAB"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)
  - ❌ PV5 | variant=S2E12 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=? ta=? | 4700x1900x1920 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER" rdw="PV5"; potência incompatível: catálogo=122cv rdw=163.2cv (120kW máx)

### kia-pv5-passenger-passenger-5l — KIA PV5 PASSENGER PASSENGER 5L [conflito]

- Catálogo: 163 cv, EV, dims {"lengthMm":4695,"widthMm":1895,"heightMm":1899,"wheelbaseMm":2995}
- Motivo: existem 20 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%PV5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2785 linhas, 20 grupos)
  - ❌ PV5 | variant=L2E22 ta=e6*2018/858*00361*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=F5E22 ta=e6*2018/858*00360*01 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=L2E12 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 | variant=L3E22 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 CREWCAB | variant=L2E22 ta=e4*KS18/858*00073*00 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5 CREWCAB"
  - ❌ PV5 | variant=F7E22 ta=e6*2018/858*00360*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 CREWCAB | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5 CREWCAB"
  - ❌ PV5 | variant=F5E12 ta=e6*2018/858*00360*01 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=S2E22 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5CC | variant=? ta=? | 5040x2020x2710 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5CC"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 | variant=? ta=? | 4700x1900x1930 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"

### kia-pv5-passenger-passenger-7l-long-range — KIA PV5 PASSENGER PASSENGER 7L LONG RANGE [conflito]

- Catálogo: 163 cv, EV, dims {"lengthMm":4695,"widthMm":1895,"heightMm":1899,"wheelbaseMm":2995}
- Motivo: existem 19 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%PV5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2785 linhas, 19 grupos)
  - ❌ PV5 | variant=L2E22 ta=e6*2018/858*00361*00 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=F5E22 ta=e6*2018/858*00360*01 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=L2E12 ta=e6*2018/858*00361*02 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 | variant=L3E22 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 CREWCAB | variant=L2E22 ta=e4*KS18/858*00073*00 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5 CREWCAB"
  - ❌ PV5 | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=F7E22 ta=e6*2018/858*00360*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=S2E22 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=F5E12 ta=e6*2018/858*00360*00 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 CREWCAB | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5 CREWCAB"
  - ❌ PV5 | variant=? ta=? | 5010x1900x2000 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5CC | variant=? ta=? | 5040x2020x2720 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5CC"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)

### kia-pv5-passenger-passenger-wav — KIA PV5 PASSENGER PASSENGER WAV [conflito]

- Catálogo: 163 cv, EV, dims {"lengthMm":4695,"widthMm":1895,"heightMm":1899,"wheelbaseMm":2995}
- Motivo: existem 18 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%PV5%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (2785 linhas, 18 grupos)
  - ❌ PV5 | variant=L2E22 ta=e6*2018/858*00361*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=F5E22 ta=e6*2018/858*00360*01 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=L2E12 ta=e6*2018/858*00361*02 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 | variant=L3E22 ta=e6*2018/858*00361*03 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 CREWCAB | variant=L2E22 ta=e4*KS18/858*00073*00 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5 CREWCAB"
  - ❌ PV5 | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=F7E22 ta=e6*2018/858*00360*02 | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=S2E22 ta=e6*2018/858*00361*03 | 4500x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"
  - ❌ PV5 | variant=F5E12 ta=e6*2018/858*00360*00 | 4700x1900x1900 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5 CREWCAB | variant=? ta=? | 4700x1900x1900 wb=3000 | 120kW/163.2cv cont=40kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5 CREWCAB"
  - ❌ PV5CC | variant=? ta=? | 5040x2020x2720 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5CC"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)
  - ❌ PV5CC | variant=? ta=? | 5040x2020x2710 wb=3000 | 89.4kW/121.6cv cont=29.8kW | fuel=[Elektriciteit] | modelo base diferente: catálogo="PV5 PASSENGER PASSENGER" rdw="PV5CC"; potência incompatível: catálogo=163cv rdw=121.6cv (89.4kW máx)

### kia-seltos-x-line — KIA SELTOS X-LINE [conflito]

- Catálogo: 180 cv, Petrol, dims {"lengthMm":4430,"widthMm":1830,"heightMm":1620,"wheelbaseMm":2690}
- Motivo: existem 6 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%SELTOS%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (286 linhas, 6 grupos)
  - ❌ SELTOS | variant=C5P22 ta=e6*2018/858*00409*02 | 4430x1830x1620 wb=2690 | 75kW/102cv cont=15kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="SELTOS X LINE" rdw="SELTOS"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=180cv rdw=102.0cv (75kW máx)
  - ❌ SELTOS | variant=C5P12 ta=e6*2018/858*00409*00 | 4430x1830x1620 wb=2690 | 132.4kW/180cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SELTOS X LINE" rdw="SELTOS"
  - ❌ SELTOS | variant=C5P22 ta=e6*2018/858*00409*02 | 4430x1830x1610 wb=2690 | 75kW/102cv cont=15kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="SELTOS X LINE" rdw="SELTOS"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=180cv rdw=102.0cv (75kW máx)
  - ❌ SELTOS EX | variant=? ta=? | 4380x1800x1610 wb=2630 | 107kW/145.5cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SELTOS X LINE" rdw="SELTOS EX"; potência incompatível: catálogo=180cv rdw=145.5cv (107kW máx)
  - ❌ SELTOS | variant=? ta=? | 4370x1800x1620 wb=2630 | 109kW/148.2cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SELTOS X LINE" rdw="SELTOS"; potência incompatível: catálogo=180cv rdw=148.2cv (109kW máx)
  - ❌ SELTOS | variant=C5P24 ta=e6*2018/858*00409*02 | 4430x1830x1620 wb=2690 | 95kW/129.2cv cont=31.7kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="SELTOS X LINE" rdw="SELTOS"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=180cv rdw=129.2cv (95kW máx)

### kia-sorento-hev-concept — KIA SORENTO HEV CONCEPT [ambiguo]

- Catálogo: 239 cv, HEV, dims {"lengthMm":4815,"widthMm":1900,"heightMm":1700,"wheelbaseMm":2815}
- Motivo: 59 famílias compatíveis (61 grupos); falta evidência para escolher variante única
- Query: `merk='KIA' AND handelsbenaming like '%SORENTO%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (3021 linhas, 62 grupos)
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*07 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=22.3kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*01 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=22.3kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*10 | 4820x1900x1700 wb=2820 | 117.6kW/159.9cv cont=24kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H12 ta=e4*2007/46*1530*07 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=14.7kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*09 | 4820x1900x1700 wb=2820 | 117.6kW/159.9cv cont=24kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*13 | 4820x1900x1700 wb=2820 | 132.4kW/180cv cont=34.9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*03 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=22.3kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F5H12 ta=e4*2007/46*1530*07 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=14.7kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H12 ta=e4*2007/46*1530*03 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=14.7kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H12 ta=e4*2007/46*1530*00 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=14.7kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H12 ta=e4*2007/46*1530*01 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=14.7kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*11 | 4820x1900x1700 wb=2820 | 117.6kW/159.9cv cont=24kW | fuel=[Elektriciteit,Benzine] | compatível

### kia-sorento-phev-concept — KIA SORENTO PHEV CONCEPT [ambiguo]

- Catálogo: 253 cv, PHEV, dims {"lengthMm":4815,"widthMm":1900,"heightMm":1700,"wheelbaseMm":2815}
- Motivo: 48 famílias compatíveis (48 grupos); falta evidência para escolher variante única
- Query: `merk='KIA' AND handelsbenaming like '%SORENTO%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (3021 linhas, 65 grupos)
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*07 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=22.3kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*01 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=22.3kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*10 | 4820x1900x1700 wb=2820 | 117.6kW/159.9cv cont=24kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*09 | 4820x1900x1700 wb=2820 | 117.6kW/159.9cv cont=24kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H12 ta=e4*2007/46*1530*07 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=14.7kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*03 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=22.3kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*13 | 4820x1900x1700 wb=2820 | 132.4kW/180cv cont=34.9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F5H12 ta=e4*2007/46*1530*07 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=14.7kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H12 ta=e4*2007/46*1530*03 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=14.7kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H24 ta=e4*2007/46*1530*11 | 4820x1900x1700 wb=2820 | 117.6kW/159.9cv cont=24kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H12 ta=e4*2007/46*1530*00 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=14.7kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SORENTO | variant=F7H12 ta=e4*2007/46*1530*01 | 4810x1900x1700 wb=2820 | 132.2kW/179.7cv cont=14.7kW | fuel=[Elektriciteit,Benzine] | compatível

### kia-sportage-drive — KIA SPORTAGE DRIVE [conflito]

- Catálogo: 150 cv, Petrol, dims {"lengthMm":4540,"widthMm":1865,"heightMm":1650,"wheelbaseMm":2680}
- Motivo: existem 96 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%SPORTAGE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 96 grupos)
  - ❌ SPORTAGE | variant=F5P41 ta=e4*2018/858*00079*02 | 4520x1870x1650 wb=2680 | 132.4kW/180cv cont=14.7kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="SPORTAGE DRIVE" rdw="SPORTAGE"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=150cv rdw=180.0cv (132.4kW máx)
  - ❌ SPORTAGE | variant=F5P54 ta=e4*2018/858*00079*01 | 4520x1870x1650 wb=2680 | 132.4kW/180cv cont=22.3kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="SPORTAGE DRIVE" rdw="SPORTAGE"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=150cv rdw=180.0cv (132.4kW máx)
  - ❌ SPORTAGE | variant=F5P31 ta=e11*2007/46*3144*01 | 4480x1860x1640 wb=2670 | 97kW/131.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SPORTAGE DRIVE" rdw="SPORTAGE"; potência incompatível: catálogo=150cv rdw=131.9cv (97kW máx)
  - ❌ SPORTAGE | variant=F5P61 ta=e4*2018/858*00079*06 | 4540x1870x1650 wb=2680 | 132.4kW/180cv cont=24.5kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="SPORTAGE DRIVE" rdw="SPORTAGE"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=150cv rdw=180.0cv (132.4kW máx)
  - ❌ SPORTAGE | variant=F5P81 ta=e4*2018/858*00079*07 | 4540x1870x1650 wb=2680 | 132.4kW/180cv cont=24.5kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="SPORTAGE DRIVE" rdw="SPORTAGE"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=150cv rdw=180.0cv (132.4kW máx)
  - ❌ SPORTAGE | variant=F5P71 ta=e4*2018/858*00079*06 | 4540x1870x1650 wb=2680 | 132.4kW/180cv cont=34.9kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="SPORTAGE DRIVE" rdw="SPORTAGE"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=150cv rdw=180.0cv (132.4kW máx)
  - ❌ SPORTAGE | variant=F5P31 ta=e11*2007/46*3144*00 | 4480x1860x1640 wb=2670 | 97kW/131.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SPORTAGE DRIVE" rdw="SPORTAGE"; potência incompatível: catálogo=150cv rdw=131.9cv (97kW máx)
  - ❌ SPORTAGE | variant=F5P31 ta=e11*2007/46*3144*02 | 4480x1860x1640 wb=2670 | 97kW/131.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SPORTAGE DRIVE" rdw="SPORTAGE"; potência incompatível: catálogo=150cv rdw=131.9cv (97kW máx)
  - ❌ SPORTAGE | variant=F5P21 ta=e4*2018/858*00079*00 | 4520x1870x1650 wb=2680 | 110.1kW/149.7cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="SPORTAGE DRIVE" rdw="SPORTAGE"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ SPORTAGE | variant=F5P31 ta=e11*2007/46*3144*03 | 4480x1860x1640 wb=2670 | 97kW/131.9cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SPORTAGE DRIVE" rdw="SPORTAGE"; potência incompatível: catálogo=150cv rdw=131.9cv (97kW máx)
  - ❌ SPORTAGE | variant=F5P41 ta=e11*2007/46*3144*01 | 4480x1860x1640 wb=2670 | 130kW/176.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SPORTAGE DRIVE" rdw="SPORTAGE"; potência incompatível: catálogo=150cv rdw=176.8cv (130kW máx)
  - ❌ SPORTAGE | variant=F5P44 ta=e11*2007/46*3144*01 | 4480x1860x1640 wb=2670 | 130kW/176.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="SPORTAGE DRIVE" rdw="SPORTAGE"; potência incompatível: catálogo=150cv rdw=176.8cv (130kW máx)

### kia-sportage-hev-drive — KIA SPORTAGE HEV DRIVE [ambiguo]

- Catálogo: 239 cv, HEV, dims {"lengthMm":4540,"widthMm":1865,"heightMm":1650,"wheelbaseMm":2680}
- Motivo: 85 famílias compatíveis (92 grupos); falta evidência para escolher variante única
- Query: `merk='KIA' AND handelsbenaming like '%SPORTAGE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 93 grupos)
  - ✅ SPORTAGE | variant=F5P41 ta=e4*2018/858*00079*02 | 4520x1870x1650 wb=2680 | 132.4kW/180cv cont=14.7kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P54 ta=e4*2018/858*00079*01 | 4520x1870x1650 wb=2680 | 132.4kW/180cv cont=22.3kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P31 ta=e11*2007/46*3144*01 | 4480x1860x1640 wb=2670 | 97kW/131.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P61 ta=e4*2018/858*00079*06 | 4540x1870x1650 wb=2680 | 132.4kW/180cv cont=24.5kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P81 ta=e4*2018/858*00079*07 | 4540x1870x1650 wb=2680 | 132.4kW/180cv cont=24.5kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P71 ta=e4*2018/858*00079*06 | 4540x1870x1650 wb=2680 | 132.4kW/180cv cont=34.9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P31 ta=e11*2007/46*3144*02 | 4480x1860x1640 wb=2670 | 97kW/131.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P31 ta=e11*2007/46*3144*00 | 4480x1860x1640 wb=2670 | 97kW/131.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P31 ta=e11*2007/46*3144*03 | 4480x1860x1640 wb=2670 | 97kW/131.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P41 ta=e11*2007/46*3144*01 | 4480x1860x1640 wb=2670 | 130kW/176.8cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P21 ta=e4*2018/858*00079*00 | 4520x1870x1650 wb=2680 | 110.1kW/149.7cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P31 ta=e11*2007/46*0136*15 | 4440x1860x1640 wb=2640 | 99kW/134.6cv cont=?kW | fuel=[Benzine] | compatível

### kia-sportage-phev-tech — KIA SPORTAGE PHEV TECH [ambiguo]

- Catálogo: 288 cv, PHEV, dims {"lengthMm":4540,"widthMm":1865,"heightMm":1650,"wheelbaseMm":2680}
- Motivo: 16 famílias compatíveis (17 grupos); falta evidência para escolher variante única
- Query: `merk='KIA' AND handelsbenaming like '%SPORTAGE%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 93 grupos)
  - ✅ SPORTAGE | variant=F5P41 ta=e4*2018/858*00079*02 | 4520x1870x1650 wb=2680 | 132.4kW/180cv cont=14.7kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P54 ta=e4*2018/858*00079*01 | 4520x1870x1650 wb=2680 | 132.4kW/180cv cont=22.3kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P61 ta=e4*2018/858*00079*06 | 4540x1870x1650 wb=2680 | 132.4kW/180cv cont=24.5kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P71 ta=e4*2018/858*00079*06 | 4540x1870x1650 wb=2680 | 132.4kW/180cv cont=34.9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P81 ta=e4*2018/858*00079*07 | 4540x1870x1650 wb=2680 | 132.4kW/180cv cont=24.5kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P21 ta=e4*2018/858*00079*00 | 4520x1870x1650 wb=2680 | 110.1kW/149.7cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P31 ta=e4*2018/858*00079*00 | 4520x1870x1650 wb=2680 | 132.4kW/180cv cont=7.94kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ SPORTAGE | variant=F5P74 ta=e4*2018/858*00079*07 | 4540x1870x1650 wb=2680 | 132.4kW/180cv cont=34.9kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5P44 ta=e4*2018/858*00079*00 | 4520x1870x1650 wb=2680 | 132.4kW/180cv cont=14.7kW | fuel=[Benzine,Elektriciteit] | compatível
  - ✅ SPORTAGE | variant=F5D61 ta=e5*2007/46*1081*05 | 4490x1860x1640 wb=2670 | 100kW/136cv cont=5.7kW | fuel=[Elektriciteit,Diesel] | compatível
  - ✅ SPORTAGE | variant=F5P34 ta=e4*2018/858*00079*02 | 4520x1870x1650 wb=2680 | 132.4kW/180cv cont=?kW | fuel=[Elektriciteit,Benzine] | compatível
  - ✅ SPORTAGE | variant=F5D61 ta=e5*2007/46*1081*04 | 4490x1860x1640 wb=2670 | 100kW/136cv cont=5.7kW | fuel=[Elektriciteit,Diesel] | compatível

### kia-stonic-active-6-mt-fwd — KIA STONIC ACTIVE (6 MT FWD) [ambiguo]

- Catálogo: 100 cv, Petrol, dims {"lengthMm":4165,"widthMm":1760,"heightMm":1500,"wheelbaseMm":2580}
- Motivo: 19 famílias compatíveis (26 grupos); falta evidência para escolher variante única
- Query: `merk='KIA' AND handelsbenaming like '%STONIC%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 85 grupos)
  - ✅ STONIC | variant=C5P11 ta=e5*2007/46*1077*02 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P11 ta=e5*2007/46*1077*01 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P11 ta=e11*2007/46*3777*04 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P11 ta=e5*2007/46*1077*00 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P11 ta=e11*2007/46*3777*03 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P11 ta=e11*2007/46*3777*06 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P51 ta=e5*2007/46*1077*12 | 4140x1760x1490 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P51 ta=e5*2007/46*1077*10 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P51 ta=e5*2007/46*1077*06 | 4140x1760x1510 wb=2580 | 73.5kW/99.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P51 ta=e5*2007/46*1077*06 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P51 ta=e5*2007/46*1077*08 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P51 ta=e5*2007/46*1077*09 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=?kW | fuel=[Benzine] | compatível

### kia-stonic-active-7-dct-fwd — KIA STONIC ACTIVE (7 DCT FWD) [ambiguo]

- Catálogo: 100 cv, Petrol, dims {"lengthMm":4165,"widthMm":1760,"heightMm":1520,"wheelbaseMm":2580}
- Motivo: 20 famílias compatíveis (28 grupos); falta evidência para escolher variante única
- Query: `merk='KIA' AND handelsbenaming like '%STONIC%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 82 grupos)
  - ✅ STONIC | variant=C5P11 ta=e5*2007/46*1077*02 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P11 ta=e11*2007/46*3777*04 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P11 ta=e5*2007/46*1077*01 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P11 ta=e5*2007/46*1077*00 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P11 ta=e11*2007/46*3777*06 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P11 ta=e11*2007/46*3777*03 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P51 ta=e5*2007/46*1077*10 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P51 ta=e5*2007/46*1077*12 | 4140x1760x1490 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P51 ta=e5*2007/46*1077*08 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P41 ta=e11*2007/46*3777*01 | 4140x1760x1510 wb=2580 | 73.3kW/99.7cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P41 ta=e5*2007/46*1077*00 | 4140x1760x1510 wb=2580 | 73.3kW/99.7cv cont=?kW | fuel=[Benzine] | compatível
  - ✅ STONIC | variant=C5P51 ta=e5*2007/46*1077*06 | 4140x1760x1510 wb=2580 | 73.5kW/99.9cv cont=?kW | fuel=[Benzine] | compatível

### kia-stonic-drive-6-mt-fwd — KIA STONIC DRIVE (6 MT FWD) [conflito]

- Catálogo: 100 cv, Petrol, dims {"lengthMm":4165,"widthMm":1760,"heightMm":1500,"wheelbaseMm":2580}
- Motivo: existem 80 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%STONIC%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 80 grupos)
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*04 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*12 | 4140x1760x1490 wb=2580 | 73.6kW/100.1cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P11 ta=e5*2007/46*1077*02 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*06 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*07 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P11 ta=e5*2007/46*1077*01 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*14 | 4170x1760x1490 wb=2580 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=100cv rdw=115.0cv (84.6kW máx)
  - ❌ STONIC | variant=C5P11 ta=e11*2007/46*3777*04 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*11 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*10 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P11 ta=e11*2007/46*3777*01 | 4140x1760x1510 wb=2580 | 88.3kW/120.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; potência incompatível: catálogo=100cv rdw=120.1cv (88.3kW máx)
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*06 | 4140x1760x1510 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]

### kia-stonic-drive-7-dct-fwd — KIA STONIC DRIVE (7 DCT FWD) [conflito]

- Catálogo: 100 cv, Petrol, dims {"lengthMm":4165,"widthMm":1760,"heightMm":1500,"wheelbaseMm":2580}
- Motivo: existem 83 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%STONIC%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 83 grupos)
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*04 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*12 | 4140x1760x1490 wb=2580 | 73.6kW/100.1cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P11 ta=e5*2007/46*1077*02 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*06 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*07 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P11 ta=e5*2007/46*1077*01 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"
  - ❌ STONIC | variant=C5P11 ta=e11*2007/46*3777*04 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*14 | 4170x1760x1490 wb=2580 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=100cv rdw=115.0cv (84.6kW máx)
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*11 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*15 | 4170x1760x1490 wb=2580 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=100cv rdw=115.0cv (84.6kW máx)
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*06 | 4140x1760x1510 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P11 ta=e11*2007/46*3777*01 | 4140x1760x1510 wb=2580 | 88.3kW/120.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC DRIVE" rdw="STONIC"; potência incompatível: catálogo=100cv rdw=120.1cv (88.3kW máx)

### kia-stonic-tech-6-mt-fwd — KIA STONIC TECH (6 MT FWD) [conflito]

- Catálogo: 100 cv, Petrol, dims {"lengthMm":4165,"widthMm":1760,"heightMm":1520,"wheelbaseMm":2580}
- Motivo: existem 81 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%STONIC%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 81 grupos)
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*04 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*12 | 4140x1760x1490 wb=2580 | 73.6kW/100.1cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P11 ta=e5*2007/46*1077*02 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*06 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*07 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P11 ta=e5*2007/46*1077*01 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"
  - ❌ STONIC | variant=C5P11 ta=e11*2007/46*3777*04 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*11 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*14 | 4170x1760x1490 wb=2580 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=100cv rdw=115.0cv (84.6kW máx)
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*06 | 4140x1760x1510 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*10 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*15 | 4170x1760x1490 wb=2580 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=100cv rdw=115.0cv (84.6kW máx)

### kia-stonic-tech-7-dct-fwd — KIA STONIC TECH (7 DCT FWD) [conflito]

- Catálogo: 100 cv, Petrol, dims {"lengthMm":4165,"widthMm":1760,"heightMm":1520,"wheelbaseMm":2580}
- Motivo: existem 81 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%STONIC%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (5000 linhas, 81 grupos)
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*04 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*12 | 4140x1760x1490 wb=2580 | 73.6kW/100.1cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P11 ta=e5*2007/46*1077*02 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*06 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*07 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P11 ta=e11*2007/46*3777*04 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"
  - ❌ STONIC | variant=C5P11 ta=e5*2007/46*1077*01 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*15 | 4170x1760x1490 wb=2580 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=100cv rdw=115.0cv (84.6kW máx)
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*14 | 4170x1760x1490 wb=2580 | 84.6kW/115cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=100cv rdw=115.0cv (84.6kW máx)
  - ❌ STONIC | variant=C5P11 ta=e5*2007/46*1077*00 | 4140x1760x1510 wb=2580 | 73.6kW/100.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"
  - ❌ STONIC | variant=C5P61 ta=e5*2007/46*1077*11 | 4140x1760x1490 wb=2580 | 73.5kW/99.9cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]
  - ❌ STONIC | variant=C5P11 ta=e11*2007/46*3777*01 | 4140x1760x1510 wb=2580 | 88.3kW/120.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="STONIC TECH" rdw="STONIC"; potência incompatível: catálogo=100cv rdw=120.1cv (88.3kW máx)

### kia-xceed-dynamic — KIA XCEED DYNAMIC [conflito]

- Catálogo: 115 cv, Petrol, dims {"lengthMm":4380,"widthMm":1826,"heightMm":1483,"wheelbaseMm":2650}
- Motivo: existem 74 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%XCEED%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (4316 linhas, 74 grupos)
  - ❌ XCEED | variant=BCP31 ta=e4*2007/46*1299*07 | 4400x1830x1480 wb=2650 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED DYNAMIC" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=140.0cv (103kW máx)
  - ❌ XCEED | variant=BCP41 ta=e4*2007/46*1299*18 | 4400x1830x1480 wb=2650 | 117.5kW/159.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED DYNAMIC" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=159.8cv (117.5kW máx)
  - ❌ XCEED | variant=BCP11 ta=e4*2007/46*1299*09 | 4400x1830x1480 wb=2650 | 88.3kW/120.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED DYNAMIC" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=120.1cv (88.3kW máx)
  - ❌ XCEED | variant=BCP41 ta=e4*2007/46*1299*20 | 4400x1830x1480 wb=2650 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED DYNAMIC" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=140.0cv (103kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*18 | 4400x1830x1480 wb=2650 | 77.2kW/105cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="XCEED DYNAMIC" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*10 | 4400x1830x1480 wb=2650 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="XCEED DYNAMIC" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP51 ta=e4*2007/46*1299*13 | 4400x1830x1480 wb=2650 | 117.5kW/159.8cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="XCEED DYNAMIC" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=115cv rdw=159.8cv (117.5kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*12 | 4400x1830x1490 wb=2650 | 77.2kW/105cv cont=10.1kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="XCEED DYNAMIC" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*13 | 4400x1830x1490 wb=2650 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="XCEED DYNAMIC" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP21 ta=e4*2007/46*1299*13 | 4400x1830x1480 wb=2650 | 88.3kW/120.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED DYNAMIC" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=120.1cv (88.3kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*17 | 4400x1830x1480 wb=2650 | 77.2kW/105cv cont=10.1kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="XCEED DYNAMIC" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP21 ta=e4*2007/46*1299*18 | 4400x1830x1480 wb=2650 | 88.3kW/120.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED DYNAMIC" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=120.1cv (88.3kW máx)

### kia-xceed-drive — KIA XCEED DRIVE [conflito]

- Catálogo: 115 cv, Petrol, dims {"lengthMm":4380,"widthMm":1826,"heightMm":1495,"wheelbaseMm":2650}
- Motivo: existem 75 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%XCEED%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (4316 linhas, 75 grupos)
  - ❌ XCEED | variant=BCP31 ta=e4*2007/46*1299*07 | 4400x1830x1480 wb=2650 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED DRIVE" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=140.0cv (103kW máx)
  - ❌ XCEED | variant=BCP41 ta=e4*2007/46*1299*18 | 4400x1830x1480 wb=2650 | 117.5kW/159.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED DRIVE" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=159.8cv (117.5kW máx)
  - ❌ XCEED | variant=BCP11 ta=e4*2007/46*1299*09 | 4400x1830x1480 wb=2650 | 88.3kW/120.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED DRIVE" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=120.1cv (88.3kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*18 | 4400x1830x1480 wb=2650 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="XCEED DRIVE" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*10 | 4400x1830x1480 wb=2650 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="XCEED DRIVE" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP41 ta=e4*2007/46*1299*20 | 4400x1830x1480 wb=2650 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED DRIVE" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=140.0cv (103kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*12 | 4400x1830x1490 wb=2650 | 77.2kW/105cv cont=10.1kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="XCEED DRIVE" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*13 | 4400x1830x1490 wb=2650 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="XCEED DRIVE" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP51 ta=e4*2007/46*1299*13 | 4400x1830x1480 wb=2650 | 117.5kW/159.8cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="XCEED DRIVE" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=115cv rdw=159.8cv (117.5kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*17 | 4400x1830x1480 wb=2650 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="XCEED DRIVE" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP21 ta=e4*2007/46*1299*13 | 4400x1830x1480 wb=2650 | 88.3kW/120.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED DRIVE" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=120.1cv (88.3kW máx)
  - ❌ XCEED | variant=BCP11 ta=e4*2007/46*1299*07 | 4400x1830x1480 wb=2650 | 88.3kW/120.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED DRIVE" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=120.1cv (88.3kW máx)

### kia-xceed-tech — KIA XCEED TECH [conflito]

- Catálogo: 115 cv, Petrol, dims {"lengthMm":4380,"widthMm":1826,"heightMm":1495,"wheelbaseMm":2650}
- Motivo: existem 73 grupo(s) RDW mas nenhum compatível com versão/motorização/potência
- Query: `merk='KIA' AND handelsbenaming like '%XCEED%' AND lengte IS NOT NULL AND breedte IS NOT NULL AND hoogte_voertuig IS NOT NULL` (4316 linhas, 73 grupos)
  - ❌ XCEED | variant=BCP41 ta=e4*2007/46*1299*18 | 4400x1830x1480 wb=2650 | 117.5kW/159.8cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED TECH" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=159.8cv (117.5kW máx)
  - ❌ XCEED | variant=BCP31 ta=e4*2007/46*1299*07 | 4400x1830x1480 wb=2650 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED TECH" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=140.0cv (103kW máx)
  - ❌ XCEED | variant=BCP11 ta=e4*2007/46*1299*09 | 4400x1830x1480 wb=2650 | 88.3kW/120.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED TECH" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=120.1cv (88.3kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*18 | 4400x1830x1480 wb=2650 | 77.2kW/105cv cont=?kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="XCEED TECH" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*10 | 4400x1830x1480 wb=2650 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="XCEED TECH" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP41 ta=e4*2007/46*1299*20 | 4400x1830x1480 wb=2650 | 103kW/140cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED TECH" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=140.0cv (103kW máx)
  - ❌ XCEED | variant=BCP51 ta=e4*2007/46*1299*13 | 4400x1830x1480 wb=2650 | 117.5kW/159.8cv cont=7.94kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="XCEED TECH" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=115cv rdw=159.8cv (117.5kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*12 | 4400x1830x1490 wb=2650 | 77.2kW/105cv cont=10.1kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="XCEED TECH" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*13 | 4400x1830x1490 wb=2650 | 77.2kW/105cv cont=10.1kW | fuel=[Elektriciteit,Benzine] | modelo base diferente: catálogo="XCEED TECH" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Elektriciteit, Benzine]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)
  - ❌ XCEED | variant=BCP21 ta=e4*2007/46*1299*13 | 4400x1830x1480 wb=2650 | 88.3kW/120.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED TECH" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=120.1cv (88.3kW máx)
  - ❌ XCEED | variant=BCP11 ta=e4*2007/46*1299*07 | 4400x1830x1480 wb=2650 | 88.3kW/120.1cv cont=?kW | fuel=[Benzine] | modelo base diferente: catálogo="XCEED TECH" rdw="XCEED"; potência incompatível: catálogo=115cv rdw=120.1cv (88.3kW máx)
  - ❌ XCEED | variant=BCP61 ta=e4*2007/46*1299*17 | 4400x1830x1480 wb=2650 | 77.2kW/105cv cont=10.1kW | fuel=[Benzine,Elektriciteit] | modelo base diferente: catálogo="XCEED TECH" rdw="XCEED"; motorização incompatível: catálogo=Petrol rdw=[Benzine, Elektriciteit]; potência incompatível: catálogo=115cv rdw=105.0cv (77.2kW máx)

## Confirmados

- bmw-ix3: IX3 40 variant=11HR ta=e1*2018/858*00579*03 (319.5cv, Elektriciteit)
- polestar-3: POLESTAR 3 variant=YKDD ta=e9*2018/858*11452*03 (333.1cv, Elektriciteit)
- cupra-raval: RAVAL 99KW variant=ACEEEFMA1X0 ta=e9*2018/858*11812*01 (134.6cv, Elektriciteit)
- mini-aceman: ACEMAN E variant=31GC ta=e1*2018/858*00382*00 (183.5cv, Elektriciteit)
- xpeng-p7: P7+ variant=A0A0 ta=e5*2018/858*00541*01 (312.7cv, Elektriciteit)
- fiat-topolino: TOPOLINO variant=A ta=e9*168/2013*11579*19 (?cv, Elektriciteit)
- smart-1: #1 variant=0000 ta=e1*2018/858*00227*06 (271.9cv, Elektriciteit)
- bmw-x2-m35ixdrive: X2 M35I XDRIVE variant=81GM ta=e1*2018/858*00371*01 (300.5cv, Benzine)
- bmw-m135: M135 XDRIVE variant=21GE ta=e1*2018/858*00397*00 (300.5cv, Benzine)
- toyota-bz4x: BZ4X variant=? ta=? (?cv, Elektriciteit)
- toyota-mirai: MIRAI variant=? ta=? (182.2cv, Elektriciteit)
- mini-cooper-eletrico: COOPER E variant=11GC ta=e1*2018/858*00347*02 (183.5cv, Elektriciteit)
- bmw-ix3-50-xdrive: IX3 50 XDRIVE variant=31HR ta=e1*2018/858*00579*01 (469.1cv, Elektriciteit)
- kia-seltos-sport: SELTOS variant=C5P12 ta=e6*2018/858*00409*00 (180cv, Benzine)
