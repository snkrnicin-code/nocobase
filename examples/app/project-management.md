# Program temelleri — proje yönetimi örneği

Bu örnek uygulama, pano (dashboard), proje detayları, görevler, siparişler, notlar ve kişisel üretkenlik özellikleri için veri modelini hazırlar. `examples/app/project-management.ts` dosyasındaki koleksiyonlar aşağıdaki ihtiyaçları karşılar:

- **Dashboard**: Devam eden projeler için proje adı, müşteri adı, satış ve teslim tarihleri, kalan gün, geciken görev ve geciken sipariş sayıları ile kart listesi sağlar. Kişisel takvim, anımsatıcılar ve notlar `personalEvents` koleksiyonu üzerinden gelir; kişisel görev atamaları `personalTasks` koleksiyonu ile saklanır.
- **Projeler Sayfası**: Proje detay alanları (müşteri adı, proje adı/zengin metin, satış, başlangıç, termin, açıklama) ve termin takibi (`remainingDays`, `isOverdue`) hazırdır. Alt proje, görev, sipariş, not ve yazışma ilişkileri hazırdır. Yazışmalar değiştirilemez/silinemez.
- **Görevler ve Siparişler**: Görev durumu seti (beklemede, devam ediyor, tamamlandı, gecikti) otomatik gecikme/tamamlanma tarihi hesapları ile gelir. Siparişlerde “Sipariş Edildi” durumunda termin zorunludur; gecikme bayrağı otomatik hesaplanır.
- **Kullanıcılar ve Roller**: `members` koleksiyonu kullanıcı temel bilgilerini ve rol etiketlerini (yönetici, proje yöneticisi, ekip üyesi) saklar.

## Yerelde çalıştırma

1) Bağımlılıkları kurun (tek seferlik):

```bash
yarn install
```

2) Çevresel değişkenleri ayarlayın (SQLite hızlı başlangıç örneği):

```bash
export DB_DIALECT=sqlite
export DB_STORAGE=./storage/project-management.db
export APP_PORT=13000
export DB_TIMEZONE=+00:00
```

3) Şema senkronizasyonu:

```bash
yarn run:example app/project-management db:sync
```

4) Sunucuyu başlatın:

```bash
yarn run:example app/project-management start
```

5) Dashboard kartlarını okuyun:

```bash
curl http://localhost:13000/api/project-dashboard:list
```

## Docker ile kurulum

`docker/project-management.compose.yml` minimal bir Postgres + uygulama yığını sunar. Adımlar:

1) Veri klasörlerini hazırlayın:

```bash
mkdir -p storage/project-management/postgres
```

2) Compose dosyasını çalıştırın:

```bash
docker compose -f docker/project-management.compose.yml up -d
```

Bu komut:

- Postgres 15 konteynerini `project_management` veritabanı ile ayağa kaldırır.
- Proje dizinini `/app` olarak bağlayıp `project-management` örneğini otomatik `db:sync` + `start` komutlarıyla başlatır.

3) Sağlık kontrolü: birkaç saniye sonra API’ye istek atın.

```bash
curl http://localhost:13000/api/project-dashboard:list
```

> Varsayılan portlar: uygulama `13000`, Postgres `54322`. Gerekirse `docker/project-management.compose.yml` içindeki `ports` değerlerini güncelleyebilirsiniz.

## Koleksiyonlar ve önemli kurallar

- `projects`: Termin yaklaştıkça `remainingDays` ve `isOverdue` otomatik güncellenir; arşiv ve şablon bayrakları mevcut.
- `subProjects`: Proje alt kırılımları.
- `tasks`: Tamamlandı durumunda `completedAt` otomatik dolar; tamamlanmamış ve son tarihi geçen görevler `overdue` durumuna çekilir.
- `orders`: “Sipariş Edildi” durumunda termin zorunludur; teslim edilmemiş ve geçmiş terminli siparişler `delayed` olarak işaretlenir.
- `projectMessages`: Güncellemeye ve silmeye kapalı, log niteliğinde yazışma alanı.
- `personalEvents` ve `personalTasks`: Kişisel takvim, anımsatıcılar, notlar ve görev atamaları için temel alanlar.

Dashboard kaynağı: `project-dashboard` resource’u, proje kartları ile kişisel takvim/görev özetini tek uç noktada verir. 
