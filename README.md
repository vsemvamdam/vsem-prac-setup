# VSEM PRAC · SETUP

[English](#english) · [20 параметров / 20 settings](#console) · [Проверки / Verification](docs/settings.md)

Сравните прицел, положение оружия и радар на двенадцати мишенях в CS2. Порядок целей одинаковый для обеих серий. В конце видны оружие, время и точность.

**В этой локальной сборке доступны черновики A/B и стрельба с текущими настройками.** Запись параметров и автоматическое создание копии отключены во всех трёх режимах. Доступ к клиенту и сохранения ещё не проверены в игре. Версия 1.1.0 в [Мастерской](https://steamcommunity.com/sharedfiles/filedetails/?id=3858592791) отличается и может менять настройки сразу при выборе набора.

![Серия на 12 мишенях с указателем следующей цели](media/v26-setup-1.jpg)

## До тренировки

1. Сохраните код прицела. Выполните [четыре запроса](#console) в консоли по одной строке и сохраните полный вывод **вне CS2**. Если игра не принимает цепочки, вводите по одному имени без числа. Сохраните также разрешение и соотношение сторон.
2. В одиночной игре вступите в команду и откройте меню клавишей **E** или командой `!setup`. Выберите A, вкладку и набор. Подстройте значения кнопками **−** и **+**. Пустые вкладки при переключении A/B наследуют выбранные настройки. **Копия** заменяет второй черновик и сбрасывает его результат. Правка сбрасывает результат изменённого профиля.
3. Выберите оружие. **Стрелять с текущими** запускает серию без применения черновика. После старта стреляйте по отмеченным целям с линии огня. Такой результат виден отдельно от A/B. **Свободный тир** отключает таймер. `!range` начинает новую серию, `!ru` и `!en` меняют язык во время стрельбы.

## Применение и возврат в проверенном режиме

Эти действия требуют подтверждённого доступа к настройкам и хранилищу. Если подтверждение недоступно, используйте ручную сверку.

1. Нажмите **Применить**. Просмотрите все заполненные вкладки и изменения на страницах сравнения. Настройки могут остаться после выхода. Первая операция требует **Создать копию и применить**. Отмена оставляет клиент без изменений. Недоступная группа в плане блокирует всю операцию.
2. **Отправлено** означает ожидание ответа. Дождитесь **Проверено** и проверьте значения в консоли. Результат записывается в A или B только для проверенного профиля. Для сравнения измените второй черновик, подтвердите его отдельно и повторите серию с тем же оружием.
3. **До выхода** откройте **Вернуть мои настройки** или `!restore`. Команда открывает сверку. Цель возврата — исходное число. Знак `=` означает совпадение, `?` — возможное выполнение, `×` — требуется ручная проверка. При конфликте `!` нажимайте **Пропуск**, чтобы выбрать **Оставить** или **Вернуть** для этого поля. Пропущенные конфликты остаются открытыми. Проверьте выбор и подтвердите возврат.
4. При частичном результате повторно сравните остаток. **Отменить шаги** возвращает только проверенные шаги последнего прерванного применения к состоянию перед ним. **Оставить изменения** с отдельным подтверждением завершает цикл. Последняя копия доступна в **Исходных** до явного начала нового цикла с заменой копии.

Закрытие панели, смерть, смена команды и конец серии не возвращают настройки. После сбоя выберите **Сравнить и вернуть**, **Оставить текущее** или **Позже**. Последний вариант сохраняет доступ к тиру и блокирует новое применение. Сверьте устройство, профиль и разрешение. Совпадение с целью не доказывает, кто менял настройку. При повреждённой копии или другом устройстве сверьтесь со своими записями.

**Ручной возврат.** Снимите страницы **Исходные** по группам. Если видны только имена, нужны ваши записи до тренировки. В главном меню введите одно имя со своим исходным числом, затем запросите то же имя без числа. Например, `cl_crosshaircolor_a 173` подходит только при прежнем значении 173. Повторяйте по одному полю. Не вставляйте вывод консоли как команды, не сбрасывайте весь конфиг и не подставляйте заводские значения или A/B вместо утраченного оригинала.

## English

Compare your crosshair, viewmodel and radar on the same twelve targets. The range reports weapon, time and accuracy.

**This local build offers A/B drafts and shooting with current settings.** Client writes and automatic backups are disabled in all three modes pending in-game verification. The separate [Workshop release 1.1.0](https://steamcommunity.com/sharedfiles/filedetails/?id=3858592791) can change settings as soon as you select a preset.

### Before training

1. Save your crosshair code. Run the [four queries](#console) one line at a time. Keep the full output, resolution and aspect ratio **outside CS2**. If chained queries fail, enter one name at a time without a value.
2. Join either team in solo play. Press **E** or type `!setup`. Choose A, a tab and a preset. Adjust values with **−** and **+**. Switching A/B fills empty tabs from the previous draft. Editing clears that profile’s score. **Copy** replaces the other draft and clears its score.
3. Pick a weapon. **Shoot with current settings** starts a separate, unassigned run. Stay at the firing line and shoot the marked targets in order. **Free aim** has no timer. Use `!range` to restart or `!ru` and `!en` to switch languages mid-run.

### Apply and restore in a verified mode

These controls require confirmed client and storage access. Use the manual procedure if confirmation is unavailable.

1. Select **Apply** and review changes across all populated tabs. Changes can persist after exit. Confirm **Back up and apply** or cancel. An unavailable group in the plan blocks the entire operation.
2. **Sent** is awaiting readback. Wait for **Verified** and check the console. Only a verified profile can receive an A/B result. Change the other draft, apply it separately and repeat with the same weapon.
3. **Before leaving**, choose **Restore my settings** or type `!restore` to compare. The target is the original. `=` means already equal, `?` means possibly executed and `×` requires manual review. For each conflict marked `!`, click **Skip** to cycle through **Keep** and **Restore**. Skipped conflicts remain open. Review your decisions and confirm.
4. If partial, review the remaining keys again. **Undo steps** returns only verified steps of an interrupted apply to their previous values. **Keep changes** closes the cycle after a separate confirmation. **Originals** keeps the last backup available until you confirm its replacement.

Closing the panel, death, team changes and the end of a run leave settings in place. After an interruption choose **Compare and restore**, **Keep current** or **Later**. Later keeps the range available and blocks new applies. Check the device, profile and resolution. A matching target cannot establish authorship. For a damaged save or a different device, compare your own records manually.

**Manual recovery.** Capture each group under **Originals**. If only names appear, use your external records. In the main menu, enter one name with your own previous number, then query that name alone. Use `cl_crosshaircolor_a 173` only if your alpha was 173. Repeat one field at a time. Never execute pasted console output, reset the entire config or substitute defaults or drafts for a missing original.

## Console

```text
cl_crosshairstyle; cl_crosshaircolor_a; cl_crosshaircolor_r; cl_crosshaircolor_g; cl_crosshaircolor_b
cl_crosshair_length; cl_crosshair_gap; cl_crosshair_thickness; cl_crosshairdot; cl_crosshair_drawoutline
viewmodel_fov; viewmodel_offset_x; viewmodel_offset_y; viewmodel_offset_z
cl_radar_scale; cl_hud_radar_scale; cl_radar_always_centered; cl_radar_rotate; cl_hud_color; cl_radar_icon_scale_min
```

## Локальный запуск / Local play

В готовом ZIP откройте папку `play`. Файл `maps/vsem_setup.vpk` скопируйте в `game/csgo/maps` установленной игры, только если там нет одноимённого файла. Остальные три файла VPK оставьте вместе. В консоли CS2 выполните команды ниже, указав свой путь без пробелов. После игры можно убрать добавленную копию карты.

Open `play` in the release ZIP. Copy `maps/vsem_setup.vpk` into your CS2 installation's `game/csgo/maps` only if a file with that name does not already exist. Keep the three add-on VPK files together. In the CS2 console, use the following commands with your own path without spaces. You can remove the map copy you added after playing.

```text
game_type 3
game_mode 0
sv_lan 1
map vsem_setup customgamemode=D:/Maps/Setup/play/vsem_setup.vpk
```

## Сборка / Build

Windows · Python 3.11+ · Counter-Strike 2 Workshop Tools

```powershell
python build.py --sdk "D:/SteamLibrary/steamapps/common/Counter-Strike Global Offensive" --out out
```

Укажите путь к установленной игре и новую папку для результата. Для локального запуска используйте `out` вместо `play`. В `source/maps` лежит сцена Hammer, в `source/scripts` — логика тира, в `source/panorama` — меню и радар. Настройки режима находятся в `game`. Для проверки логики и восстановления без запуска игры выполните обе команды ниже.

Use your CS2 installation path and a new output directory. For local play, use `out` in place of `play`. The Hammer scene is in `source/maps`, the range logic in `source/scripts`, the menu and radar in `source/panorama`, and the match configuration in `game`. Run both commands below for offline range and recovery checks.

```powershell
node tests/range.mjs
node tests/settings.mjs
```
