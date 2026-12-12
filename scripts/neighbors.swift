// Feed a JSON dictionary of action -> space-separated seeds on stdin.
// The browser receives only the reviewed vocabulary, never model weights.
import Foundation
import NaturalLanguage
guard let model = NLEmbedding.wordEmbedding(for: .english) else {
    fatalError("English word embeddings are unavailable on this Mac")
}
let seeds = try JSONDecoder().decode([String:String].self, from: FileHandle.standardInput.readDataToEndOfFile())
var result = [String:[String:Double]]()
for (intent, words) in seeds {
    var candidates = [String:Double]()
    for seed in ([intent] + words.components(separatedBy: " ")) {
        for (word, distance) in model.neighbors(for: seed, maximumCount: 60) {
            guard word.allSatisfy({ $0.isASCII && $0.isLetter }) else { continue }
            candidates[word,default:0] += 1 / (0.25 + distance * distance)
        }
    }
    result[intent] = candidates
}
FileHandle.standardOutput.write(try JSONEncoder().encode(result))
