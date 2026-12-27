# Настройки SETUP / SETUP settings

CS2 **27459479** · **1.42.0.2** · ClientVersion **2000955** · SourceRevision **11349698**

**—/—** означает, что чтение клиентского значения и запись не проверены. Запись отключена. C — прицел, V — положение оружия, R — радар и HUD. VPK означает локальный запуск с `customgamemode`. Для каждого режима нужны независимые результаты. Диапазоны в таблице задают допуск для проверки данных. Реальные ограничения на этой сборке требуют сверки в G01 и G03.

**—/—** means client read and write are both unverified. Writes are disabled. C is crosshair, V is viewmodel, R is radar and HUD. VPK denotes local `customgamemode`. Each mode needs independent evidence. These are validation bounds. G01 and G03 must confirm the actual limits for this build.

| Группа / Group | ConVar | Тип / Type | Диапазон проверки / Accepted | Tools | VPK | Workshop |
|---|---|---|---|---|---|---|
| C | `cl_crosshairstyle` | int | 0…9 | —/— | —/— | —/— |
| C | `cl_crosshaircolor_a` | int | 0…255 | —/— | —/— | —/— |
| C | `cl_crosshaircolor_r` | int | 0…255 | —/— | —/— | —/— |
| C | `cl_crosshaircolor_g` | int | 0…255 | —/— | —/— | —/— |
| C | `cl_crosshaircolor_b` | int | 0…255 | —/— | —/— | —/— |
| C | `cl_crosshair_length` | int | 0…255 | —/— | —/— | —/— |
| C | `cl_crosshair_gap` | int | -3840…3840 | —/— | —/— | —/— |
| C | `cl_crosshair_thickness` | int | 0…32 | —/— | —/— | —/— |
| C | `cl_crosshairdot` | bool | false, true | —/— | —/— | —/— |
| C | `cl_crosshair_drawoutline` | int | 0…2 | —/— | —/— | —/— |
| V | `viewmodel_fov` | float | 60…68* | —/— | —/— | —/— |
| V | `viewmodel_offset_x` | float | -2…2.5 | —/— | —/— | —/— |
| V | `viewmodel_offset_y` | float | -2…2 | —/— | —/— | —/— |
| V | `viewmodel_offset_z` | float | -2…2 | —/— | —/— | —/— |
| R | `cl_radar_scale` | float | 0.25…1 | —/— | —/— | —/— |
| R | `cl_hud_radar_scale` | float | 0.8…1.3 | —/— | —/— | —/— |
| R | `cl_radar_always_centered` | bool | false, true | —/— | —/— | —/— |
| R | `cl_radar_rotate` | bool | false, true | —/— | —/— | —/— |
| R | `cl_hud_color` | int | 0…12* | —/— | —/— | —/— |
| R | `cl_radar_icon_scale_min` | float | 0.4…1.25 | —/— | —/— | —/— |

Диапазоны сверены с [дампом ConVar](https://github.com/SteamTracking/GameTracking-CS2/blob/master/DumpSource2/convars.txt). Звёздочка у HUD означает набор документированных цветов 0…12 без заявленной жёсткой границы. Для Low и редактора выбран интервал FOV 60…68 из дампа. Старое значение 54 исключено из черновиков. Клиентский минимум не измерен. Оригинал за пределами принятого диапазона блокирует группу без округления и ограничения.

Bounds follow the [ConVar dump](https://github.com/SteamTracking/GameTracking-CS2/blob/master/DumpSource2/convars.txt). The HUD asterisk marks documented colours 0…12 with no published hard bound. Low and the editor use FOV 60…68 from the dump. The old 54 is excluded from drafts. The client minimum is unmeasured. An out-of-range original locks its group without rounding or clamping.

## Чтение и журнал

- Локальные декларации и пример `cs_script_demo/maps/scripts/setup.js` описывают серверный `point_script`. `GetConvarNumber` должен вернуть конечное число, для int обязательно целое. `GetConvarBoolean` принимает только логический результат. int и bool сравниваются точно. Для float требуется одинаковое представление `Math.fround`. В журнале остаётся полное число. `GetConvarString` годится для диагностического сравнения в G01. Строковых ключей в реестре нет. Преобразования строк и подстановка значений при сбое исключены.
- Консоль не принимает номер игрока в методах чтения. Только подтверждённый локальный контекст с одним человеком, контроллером владельца и закрытым от посторонних хранилищем допускает чтение копии. Для записи дополнительно нужны подтверждённая долговечность и разрешение для всей группы. В сборке `verifiedContext` не выдаёт такого допуска. Ни команда чата, ни переменная клиента не могут его включить.
- `cl_crosshair_screen_height` и `viewmodel_presetpos` читаются только для проверки зависимостей. Отсутствие значения или несовпадение с копией закрывает соответствующую группу. Проверяйте их также независимо до и после смены разрешения. Даже совпадение сохранённой высоты не гарантирует то же разрешение экрана. Не включайте группу при необратимом побочном изменении. Команды запуска `mp_*` и `bot_*` относятся только к серверу.
- Сохранение ограничено 16 КиБ UTF-8. Пустая строка, пустой объект и объект с разделом `vsemRange` допускают первый цикл. В существующем документе меняется только `vsemSetup`. Неизвестный формат, повторы, ошибка хранения или расхождение с последней прочитанной строкой блокируют запись. Маска 1/2/4 соответствует C/V/R. Схема 1 хранит поколение, исходные значения, условия чтения, подтверждённые, возможные и оставленные значения и намерение с `before` и `target`.
- Единственный кандидат на запись — `Console.SetConvar`. Приём команды проверяется через тот же `SetThink`, максимум 16 проверок или 0,5 секунды игрового времени. При расхождении очередь останавливается. Совпадение с `before` может означать, что шаг не исполнился. Сверяются также предыдущие подтверждённые значения. Совпадение с `target` после прерывания требует ручного подтверждения. Третье значение по умолчанию пропускается.
- [Valve описывает](https://store.steampowered.com/news/posts/?appids=730&enddate=1773873326&feed=steam_community_announcements) общий лимит Workshop 1 МБ по умолчанию и Steam Cloud. Вызов записи синхронный. Первое чтение обращается к диску, повторное может читать кэш. Проверка после записи не гарантирует сохранность при аварии или синхронизацию. Между проверкой и изменением возможна внешняя правка.

## Reading and recovery

- The installed declarations and `cs_script_demo/maps/scripts/setup.js` describe a server-side `point_script`. `GetConvarNumber` must yield a finite number, integral for int. `GetConvarBoolean` must yield a boolean. Compare int and bool exactly and floats by identical `Math.fround` representations. Keep full numbers in the journal. `GetConvarString` is useful for diagnostics during G01. There are no string keys or coercion fallbacks.
- Console getters have no player slot. Reading a backup requires verified local solo ownership, a matching controller and a private store. Writes also require proven durability and full group support. This build’s `verifiedContext` grants no such access. Chat and client variables cannot enable it.
- `cl_crosshair_screen_height` and `viewmodel_presetpos` are read-only dependencies. Missing or changed values block the corresponding group. Check both independently across resolution changes. An unchanged saved height cannot prove the current resolution. Keep a group disabled if a side effect cannot be reversed. The `mp_*` and `bot_*` startup commands are server-only.
- The UTF-8 envelope is limited to 16 KiB. An empty string, empty object or object containing the `vsemRange` section can start a cycle. Only `vsemSetup` is replaced in an existing save. An unknown format, duplicates, storage failure or mismatch against the last read blocks writes. Mask bits 1/2/4 stand for C/V/R. Schema 1 tracks the generation, originals, guards, confirmed, possible and retained values and an intent with `before` and `target`.
- `Console.SetConvar` is the only candidate write path. The range’s `SetThink` polls for up to 16 checks or 0.5 game seconds. Discrepancies stop the queue. A match with `before` may mean the step never ran. Earlier confirmed changes still count. A match with `target` after interruption requires manual confirmation. Third values are skipped by default.
- [Valve documents](https://store.steampowered.com/news/posts/?appids=730&enddate=1773873326&feed=steam_community_announcements) a default 1 MB Workshop limit and Steam Cloud. Writes are synchronous. First read accesses disk and later reads can use cache. Immediate readback cannot guarantee crash durability or synchronization. External changes can race a write.

## Проверка в игре / In-game checks

Используйте отдельный тестовый профиль с независимой контрольной копией. Для каждого режима и каждого ключа отдельно запишите сборку, разрешение, исходное число из консоли, ответ API, цель, фактическое значение, возврат, главное меню и холодный перезапуск. Сравните два известных набора с изменениями в обоих направлениях, включая скрытые зависимости. Проверяйте задержку записи и подтверждайте результат независимо в консоли. Проверьте пустое, отключённое и недоступное хранилище. Проверяйте Workshop только для уже доступной идентичной версии.

Use an isolated test profile with an independent control backup. For each mode and key record the build, resolution, console original, API read, target, actual, restore, main menu and cold restart. Compare two known configurations changed in both directions, including hidden dependencies. Measure write latency and confirm independently in the console. Test empty, disabled and unavailable storage. Only test Workshop if the identical build is already available.

[Console API](https://cs2opendev.github.io/CS2OpenDev-Docs/scripting/api/IConsole/) · [Point script](https://cs2opendev.github.io/CS2OpenDev-Docs/scripting/api/IPointScript/) · [Custom HUD](https://cs2opendev.github.io/CS2OpenDev-Docs/scripting/api/CustomHudLayout/)
