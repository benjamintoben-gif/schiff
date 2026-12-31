sudo apt-get -qq install -y poppler-utils >/dev/null
U=https://www.elwis.de/DE/Service/Daten-und-Fakten/Technische-Daten; A='Mozilla/5.0'; mkdir -p roh/br
for n in Brueckentafeln-Elbe-neu Brueckenuebersicht-Elbe DEK-Nord DEK-Sued DHK GDWS-Hannover GDWS-Magdeburg GDWS-Mainz GDWS-Muenster GDWS-Wuerzburg Main RHK WDK Zulassung-Fahrzeuge-West; do
 curl -sSL -m 60 -A "$A" -o /tmp/x "$U/$n"; t=$(file -b /tmp/x | cut -c1-30)
 case "$t" in PDF*) pdftotext -layout /tmp/x roh/br/$n.txt;; *) sed 's/<\/t[dh]>/ | /g; s/<\/tr>/\n/g; s/<br[^>]*>/ /g; s/<[^>]*>//g' /tmp/x | tr -s ' \t' | grep -vE '^\s*$' > roh/br/$n.txt; curl -sSL -m 60 -A "$A" -o /tmp/y "$U/$n.pdf?__blob=publicationFile"; file -b /tmp/y | grep -q ^PDF && pdftotext -layout /tmp/y roh/br/$n.txt;; esac
 echo "ERG $n $t $(wc -l < roh/br/$n.txt)"; grep -oE 'href="[^"]*(pdf|xls)[^"]*"' /tmp/x | sort -u | head -12 | sed 's/^/   L /'
done
