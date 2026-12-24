# Contrato de Feed de Parceiros — AXIS // 3D (Versão 1.0)

Modelo de integração voluntária para **marcas e importadores oficiais em Portugal**, apenas para **veículos novos**, à semelhança do modelo de feeds do KuantoKusta.

- **Sem scraping não autorizado:** apenas são exibidos os dados enviados ou autorizados expressamente pelo parceiro.
- **Ligação direta para a marca:** cada veículo inclui `officialUrl` (HTTPS) para encaminhar o utilizador à página oficial do modelo ou configurador.
- **Silhuetas 3D genéricas por omissão:** não são exigidas fotos nem modelos 3D das marcas para aparecer no comparador (e não se reutilizam ativos sem licença escrita).
- **Schema de validação:** [`src/services/vehicle/partnerFeedSchema.ts`](../src/services/vehicle/partnerFeedSchema.ts) (`Zod`).

---

## Estrutura do ficheiro JSON

```json
{
  "schemaVersion": "1.0",
  "partner": {
    "name": "Nome do Importador / Marca PT",
    "website": "https://www.exemplo.pt",
    "contactEmail": "parcerias@exemplo.pt",
    "authorized": true,
    "authorizedAt": "2026-12-24",
    "scope": "new_vehicles_pt"
  },
  "generatedAt": "2026-12-24T18:00:00Z",
  "vehicles": [
    {
      "id": "exemplo-suv-ev-long-range",
      "brand": "Exemplo",
      "model": "SUV EV",
      "version": "Long Range",
      "year": 2026,
      "typeApproval": "e9*2018/858*00000*00",
      "bodyStyle": "SUV",
      "fuelType": "EV",
      "priceEur": 42900,
      "officialUrl": "https://www.exemplo.pt/modelos/suv-ev",
      "dimensionsMm": {
        "lengthMm": 4550,
        "widthMm": 1850,
        "widthWithMirrorsMm": 2090,
        "heightMm": 1610,
        "wheelbaseMm": 2760
      },
      "massKg": {
        "emptyKg": 1820,
        "runningOrderKg": 1920,
        "maxPermissibleKg": 2410
      },
      "practicality": {
        "doors": 5,
        "seats": 5,
        "bootLitres": 490,
        "frunkLitres": 35
      },
      "energy": {
        "batteryKwh": 74,
        "rangeWltpKm": 520,
        "consumptionValue": 16.2,
        "consumptionUnit": "kWh/100 km",
        "chargeAcKw": 11,
        "chargeDcKw": 180,
        "charge10to80Min": 28,
        "co2Gkm": 0
      },
      "performance": {
        "powerHp": 218,
        "torqueNm": 310,
        "accel0to100S": 7.1,
        "topSpeedKmh": 180
      },
      "features": ["rear_camera", "acc", "heat_pump", "carplay_android", "isofix"]
    }
  ]
}
```

---

## Campos obrigatórios vs. opcionais

| Campo | Obrigatório | Regra |
|---|---|---|
| `partner.authorized` | Sim | Tem de ser `true` (autorização expressa de exibição e comparação). |
| `partner.scope` | Sim | Fixo em `"new_vehicles_pt"` (apenas carros novos). |
| `id`, `brand`, `model`, `year` | Sim | Identificação estável da versão. |
| `bodyStyle` | Sim | `Sedan`, `SUV`, `Hatchback`, `Estate` ou `Coupe`. |
| `fuelType` | Sim | `EV`, `PHEV`, `HEV`, `Petrol` ou `Diesel`. |
| `priceEur` | Sim | PVPR em Portugal (EUR, inteiro, IVA incluído). |
| `officialUrl` | Sim | URL HTTPS oficial do modelo. |
| `typeApproval` | Opcional (recomendado) | Código de homologação europeia; permite validar medidas automaticamente contra registos públicos abertos (CC0). |
| `dimensionsMm` | Opcional | Se omitido, o comparador pode cruzar por `typeApproval` com registos abertos (em mm). `widthMm` é **sem espelhos**. |
| `massKg`, `practicality`, `energy`, `performance` | Opcional | Tudo o que for omitido fica assinalado como "sem dados" — nunca é inventado. |
| `features` | Opcional | IDs canónicos definidos em [`src/lib/extractFeatures.ts`](../src/lib/extractFeatures.ts). |

---

## IDs canónicos de `features`
- **Segurança:** `aeb`, `blind_spot`, `isofix`, `matrix_led`
- **Assistência:** `acc`, `lane_assist`, `rear_camera`, `camera_360`, `parking_sensors`, `auto_park`, `hud`
- **Conforto:** `panoramic_roof`, `heated_seats`, `heated_wheel`, `keyless`, `electric_tailgate`, `adaptive_suspension`, `climate_auto`
- **Multimédia:** `carplay_android`, `wireless_charging`, `premium_audio`, `ota`
- **Carregamento & EV:** `heat_pump`, `v2l`, `battery_precond`, `one_pedal`

---

## Regras de atualização e revogação
1. O parceiro pode atualizar o feed diariamente/semanalmente (ou enviar um JSON/CSV manual).
2. Ao revogar a autorização, a flag `BRAND_ACCESS[brand].authorized` em `src/config/brandAccess.ts` passa para `false` e os dados proprietários deixam de entrar no build público.
3. Os valores de dimensão podem ser marcados como **Verificada** quando concordam (≤ 10 mm) com a homologação europeia aberta.
