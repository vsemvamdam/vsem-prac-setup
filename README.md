# VSEM PRAC · SETUP

Сравните два прицела на одних и тех же 12 мишенях в CS2. На трёх участках тира меняется фон, а порядок целей остаётся одинаковым. В конце серии рядом с каждым профилем видны оружие, время и точность.

[Играть через Steam Workshop](https://steamcommunity.com/sharedfiles/filedetails/?id=3858592791) · [English](#english)

**Сохраните код прицела и запишите значения вида оружия, радара и интерфейса.** Карта меняет реальные настройки CS2. Они могут сохраниться после выхода. Профили A и B работают до конца сеанса и не восстанавливают исходные значения.

![Серия на 12 мишенях с указателем следующей цели](media/v26-setup-1.jpg)

## Как сравнить настройки

1. Подпишитесь на карту. В CS2 откройте **Играть → Карты из мастерской**, выберите SETUP и начните одиночную игру в пользовательском режиме. Вступите в любую команду.
2. Нажмите **E** или отправьте `!setup` в чат. Выберите профиль **A**, один из наборов и оружие. Кнопками **−** и **+** можно подстроить прицел, положение оружия и радар.
3. Нажмите **12 мишеней**, дождитесь старта и стреляйте по отмеченным квадратам, оставаясь на линии огня. Для свободной стрельбы выберите **Свободный тир**.
4. Скопируйте A в B, выберите **B** и измените один параметр. Повторите серию с тем же оружием. Сравните время и точность. При изменении профиля его результат сбрасывается. При копировании сбрасывается результат получателя.

Команда `!range` начинает новую серию. Команды `!ru` и `!en` меняют язык, не прерывая стрельбу. Надпись **Отправлено** означает, что карта передала команды игре. Проверить значения можно в настройках CS2.

## English

Compare two crosshairs on the same twelve targets against sand, shade and steel. You can also adjust your viewmodel, radar and HUD.

**Save your crosshair code and note your current viewmodel, radar and HUD settings first.** Changes can persist after you leave CS2. Profiles A and B last for one session and cannot restore your previous settings.

1. [Subscribe on Steam](https://steamcommunity.com/sharedfiles/filedetails/?id=3858592791). Open **Play → Workshop Maps**, choose SETUP, start a solo Custom match and join either team.
2. Press **E** or type `!setup` in chat. Choose a preset for **A**, adjust it with **−** and **+**, then select the AK-47, M4A1-S or USP-S.
3. Choose **12 Targets**. Wait for the timer and shoot the marked squares in order. Stay at the firing line. **Free Aim** lets you try a setup without a timer.
4. Copy A to B, select **B**, change one setting and repeat with the same weapon. Compare the time and accuracy shown for both profiles. Editing a profile clears its score. Copying clears the destination score.

Type `!range` to restart or `!en` and `!ru` to switch languages mid-run. **Sent** means the map issued the commands. Check the actual values in CS2 settings.

![Profile A with the result of a 13-shot run](media/v26-setup-2.jpg)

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

Укажите путь к установленной игре и новую папку для результата. Для локального запуска используйте `out` вместо `play`. В `source/maps` лежит сцена Hammer, в `source/scripts` — логика тира, в `source/panorama` — меню и радар. Настройки режима находятся в `game`. Для проверки логики без запуска игры выполните `node tests/range.mjs`.

Use your CS2 installation path and a new output directory. For local play, use `out` in place of `play`. The Hammer scene is in `source/maps`, the range logic in `source/scripts`, the menu and radar in `source/panorama`, and the match configuration in `game`. Run `node tests/range.mjs` to check scoring and profile changes offline.
