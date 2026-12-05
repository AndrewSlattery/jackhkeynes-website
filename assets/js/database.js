// Clue database — DataTables with per-column wildcard search

// Convert user wildcards to regex
//    .  = any single non-space character (for crossword patterns like P.PP.R)
//    *  = any sequence of characters including spaces
//    " at start = anchor to start of field (^)
//    " at end   = anchor to end of field ($)
//    All other regex metacharacters are escaped for safety.
function wildcardToRegex(term) {
  if (!term) return '';

  var anchorStart = false;
  var anchorEnd = false;

  if (term.charAt(0) === '"') {
    anchorStart = true;
    term = term.substring(1);
  }
  if (term.length > 0 && term.charAt(term.length - 1) === '"') {
    anchorEnd = true;
    term = term.substring(0, term.length - 1);
  }

  var escaped = term.replace(/([\\^$|?+()[\]{}])/g, '\\$1');
  escaped = escaped.replace(/\./g, '[^ ]');
  escaped = escaped.replace(/\*/g, '.*');

  if (anchorStart) escaped = '^' + escaped;
  if (anchorEnd) escaped = escaped + '$';

  return escaped;
}

// Natural sort: splits values into alternating text/number chunks and compares
// digit runs numerically, so "Indy2" < "Indy11" and "81" < "123".
function naturalCompare(a, b) {
  var re = /(\d+)|(\D+)/g;
  var aParts = String(a).match(re) || [];
  var bParts = String(b).match(re) || [];
  for (var i = 0; i < Math.max(aParts.length, bParts.length); i++) {
    if (i >= aParts.length) return -1;
    if (i >= bParts.length) return 1;
    var aPart = aParts[i], bPart = bParts[i];
    var aNum = parseInt(aPart, 10), bNum = parseInt(bPart, 10);
    if (!isNaN(aNum) && !isNaN(bNum)) {
      if (aNum !== bNum) return aNum - bNum;
    } else {
      var cmp = aPart.localeCompare(bPart);
      if (cmp !== 0) return cmp;
    }
  }
  return 0;
}

function debounce(fn, delay) {
  var timer;
  return function () {
    var args = arguments;
    var ctx = this;
    clearTimeout(timer);
    timer = setTimeout(function () { fn.apply(ctx, args); }, delay);
  };
}

// Export for Node.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { wildcardToRegex, naturalCompare };
}

if (typeof $ !== 'undefined') {
  $.fn.dataTable.ext.type.order['natural-asc']  = function(a, b) { return naturalCompare(a, b); };
  $.fn.dataTable.ext.type.order['natural-desc'] = function(a, b) { return naturalCompare(b, a); };

  $(document).ready(function () {

    var wrapper = document.getElementById('clue-db-wrapper');
    var cluesUrl = (wrapper && wrapper.getAttribute('data-json-url')) || '/assets/data/clues.json';

    var table = $('#cluesTable').DataTable({
      "dom": "lrtip",
      "autoWidth": false,
      "ajax": {
        "url": cluesUrl,
        "dataSrc": ""
      },
      "columns": [
        { "data": "Grid Number" },
        { "data": "Clue" },
        {
          "data": "Answer",
          "render": function (data) { return '<span>' + data + '</span>'; },
          "className": "answer-col"
        },
        {
          "data": "Enumeration",
          "render": function (data) { return '(' + data + ')'; },
          "className": "enum-col"
        }
      ],
      "columnDefs": [{ "type": "natural", "targets": 0 }],
      "order": [[2, "asc"], [0, "asc"]],
      "pageLength": 25,
      "deferRender": true,
      "orderCellsTop": true,
      "language": {
        "lengthMenu": "Show _MENU_ entries",
        "zeroRecords": "No matching clues found",
        "info": "Showing _START_ to _END_ of _TOTAL_ clues",
        "infoEmpty": "No clues available",
        "infoFiltered": "(filtered from _MAX_ total clues)",
        "loadingRecords": "Loading..."
      },
      "initComplete": function () {
        var api = this.api();
        $('#cluesTable thead .search-row th').on('click', function (e) {
          e.stopPropagation();
        });

        $('#loading-message').hide();
        $('#clue-db-wrapper').fadeIn(function () {
          api.columns.adjust();
        });
      }
    });

    var debouncedSearch = debounce(function (col, regex) {
      if (col.search() !== regex) {
        col.search(regex, true, false, true).draw();
      }
    }, 200);

    $('#cluesTable thead .search-row input').on('keyup change', function () {
      var col = table.column($(this).data('column'));
      var regex = wildcardToRegex(this.value);
      debouncedSearch(col, regex);
    });

    $('#cluesTable thead .search-row input').on('keydown', function (e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        var inputs = $('#cluesTable thead .search-row input');
        var next = inputs.eq((inputs.index(this) + 1) % inputs.length);
        next.focus().select();
      }
    });
  });
}
