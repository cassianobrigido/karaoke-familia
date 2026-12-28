@echo off
chcp 65001 >nul
echo Karaoke da Familia
echo.
echo Neste computador: http://localhost:8090
echo Na TV (mesma rede), use o IP deste computador:
for /f "tokens=2 delims=:" %%a in ('ipconfig ^| findstr /i "IPv4"') do for %%b in (%%a) do echo    http://%%b:8090
echo.
echo Deixe esta janela aberta enquanto estiver usando.
start "" http://localhost:8090
python -m http.server 8090 --directory "%~dp0public"
pause
