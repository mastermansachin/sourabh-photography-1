CREATE DATABASE IF NOT EXISTS photography_test;
CREATE USER IF NOT EXISTS 'tester'@'%' IDENTIFIED BY 'test-only';
GRANT ALL ON photography_test.* TO 'tester'@'%';
