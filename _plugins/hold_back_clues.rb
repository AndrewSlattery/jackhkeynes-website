# hold_back_clues.rb
#
# Leaves a grid's clues out of the clue database until its post is published.
# Jekyll holds back future-dated posts, but _data/clues.csv has no dates, so
# without this a scheduled grid's answers would appear in clues.json as soon as
# it was pushed. The rebuild that publishes the post also releases its clues.
#
# Grids are matched by post title: "#368: Party Animal" is Grid Number 368.

module Jekyll
  class HoldBackClues < Generator
    safe true

    def generate(site)
      clues = site.data['clues']
      return unless clues

      # read_content, unlike read_posts, includes posts that aren't due yet
      held = PostReader.new(site).read_content('', '_posts', Document::DATE_FILENAME_MATCHER)
                       .each(&:read)
                       .reject { |post| site.publisher.publish?(post) }
                       .map { |post| post.data['title'].to_s[/\A#(\d+)/, 1] }
                       .compact
      return if held.empty?

      site.data['clues'] = clues.reject { |clue| held.include?(clue['Grid Number'].to_s) }
      puts "   Clues: Holding back unpublished grids: #{held.join(', ')}"
    end
  end
end
