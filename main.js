var news
const NEWS_SIZE = 15

function getNews(keyword) {
  var url = "https://api.worldnewsapi.com/search-news?text=" + encodeURIComponent(keyword) + "&language=en";
  var apiKey = "1b0382929c2642eeaee019c088afca18";
  return fetch(url, {
    method: "GET",
    headers: {
      "x-api-key": apiKey
    }
  })
    .then(function (response) {
      if (!response.ok) {
        throw new Error("HTTP error! Status: " + response.status);
      }
      return response.json();
    })
    .then(function (data) {
      var raw = (data.news || []);
      news[keyword] = raw.map(function (a) {
        return { url: a.url, image: a.image, title: a.title, summary: a.summary };
      });
    })
    .catch(function (error) {
      console.error("getNews(" + keyword + ") failed:", error);
      news[keyword] = [];
    });
}

function loadNews() {
  var fetchPromises = []
  for (var key in news) {
    if (news[key].length === 0) fetchPromises.push(getNews(key))
  }
  $.when.apply($, fetchPromises).then(function() {
    var news_less = Array(NEWS_SIZE)
    var num_keywords = Object.keys(news).length
    var j = 0
    for (const [ key, articles ] of Object.entries(news)) {
      for (var i = 0; i < (articles || []).length; i++) {
        if (i * num_keywords + j < NEWS_SIZE) {
          news_less[i * num_keywords + j] = articles[i]
        } else break
      }
      ++j
    }
    chrome.storage.sync.set({'keywords': Object.keys(news)}, function() {
      console.log('keywords saved');
    })
    $("#news").empty()
    news_less.filter(Boolean).forEach(function(article) {
      if (!article || !article.url) return
      var bgImage = (article.image && article.image.trim()) ? article.image : ''
      var $card = $('<a>')
        .attr({ 'class': 'card', 'href': article.url, 'target': '_blank' })
        .append(
          $('<span>').attr({
            'class': 'card-header',
            'style': bgImage ? ('background-image:url(' + bgImage + ');') : ''
          })
        )
      $card.append($('<span>').addClass('card-title-text').text(article.title || ''))
      if (article.summary && article.summary.trim()) {
        $card.append($('<span>').addClass('card-description').text(article.summary.trim()))
      }
      $("#news").append($card)
    })
  })
}

$(document).ready(function () {

  $("#addButton").click(function () {
    var word = $('#addWord').val()
    if (word != "") {
      $('#keywordSelect').append($('<option>').text(word))
      news[word] = []
      $('#addWord').val("")
    }
  })

  $("#removeButton").click(function () {
    $('#keywordSelect option:selected').each(
      function() {
        delete news[($(this).text())]
        $(this).remove()
      }
    )
  })

  $('#myModal').on('hide.bs.modal', function () {
    loadNews()
  })

  news = {}
  chrome.storage.sync.get({'keywords': []}, function (result) {
    console.log('keywords gotten')
    var keywords = Array.isArray(result.keywords) ? result.keywords : []
    keywords.forEach(function(key) {
      news[key] = []
    })
    loadNews()
    for (var key in news) {
      $('#keywordSelect').append($('<option>').text(key))
    }
  })

})
