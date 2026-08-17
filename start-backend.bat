@echo off
cd Backend
set DB_USERNAME=infera
set DB_PASSWORD=12345678
set JWT_SECRET=hms_super_secret_key_change_this_in_production_2026
set MAIL_USERNAME=harikeshan123@gmail.com
set MAIL_PASSWORD=eztdtzrpgwuedjcg
mvnw.cmd spring-boot:run "-Denforcer.skip=true"
